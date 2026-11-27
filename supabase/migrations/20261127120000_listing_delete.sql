-- Listing delete (C63): an owner or an admin can permanently delete a listing.
--
-- A DELETE on properties/services was refused for many real rows:
--   * contact_events.{property_id,service_id} are ON DELETE SET NULL, but
--     contact_events_target_check required one of them (23514);
--   * bookings, sms_messages, verifications and cleaning_tasks pointed at
--     properties with no delete action (23503);
--   * a food service's menu items cascade, and their SET NULL on
--     content_change_requests.target_menu_item_id broke the menu-discount CHECK.
--
-- delete_listing() is the one path the app uses. The client DELETE grant is
-- revoked: it skipped the warning, the file cleanup and the cache bust, and
-- let any company member delete a colleague's listing.

-- record_contact_event(), the only writer, still refuses a contact with no listing.
ALTER TABLE public.contact_events DROP CONSTRAINT contact_events_target_check;

ALTER TABLE public.content_change_requests
  DROP CONSTRAINT content_change_menu_item_discount_target_check,
  ADD CONSTRAINT content_change_menu_item_discount_target_check CHECK (
    request_kind <> 'menu_item_discount' OR (
      target_type = 'service'
      AND (target_menu_item_id IS NOT NULL OR status <> 'pending')
      AND quoted_amount_gel IS NOT NULL AND quoted_amount_gel >= 0
      AND quoted_duration_hours IS NOT NULL AND quoted_duration_hours > 0
      AND pricing_package_id IS NOT NULL
    )
  );

-- The cleaner keeps the call-out (and what they earned) without the apartment.
ALTER TABLE public.cleaning_tasks
  ALTER COLUMN property_id DROP NOT NULL,
  DROP CONSTRAINT cleaning_tasks_property_id_fkey,
  ADD CONSTRAINT cleaning_tasks_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE SET NULL;

ALTER TABLE public.bookings
  DROP CONSTRAINT bookings_property_id_fkey,
  ADD CONSTRAINT bookings_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;

ALTER TABLE public.sms_messages
  DROP CONSTRAINT sms_messages_property_id_fkey,
  ADD CONSTRAINT sms_messages_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE SET NULL;

ALTER TABLE public.verifications
  DROP CONSTRAINT verifications_property_id_fkey,
  ADD CONSTRAINT verifications_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE SET NULL;

-- Dry run (default): who may delete, and what would be lost. Real run: deletes
-- and returns the files nothing else uses, for the caller to remove from
-- Storage. The caller is the server; p_actor_id is the signed-in user.
CREATE OR REPLACE FUNCTION public.delete_listing(
  p_actor_id uuid,
  p_kind text,
  p_id uuid,
  p_dry_run boolean DEFAULT true
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner uuid;
  v_today date := (now() AT TIME ZONE 'Asia/Tbilisi')::date;
  v_bookings integer := 0;
  v_upcoming integer := 0;
  v_call_outs integer := 0;
  v_applications integer := 0;
  v_promotion boolean := false;
  v_impact jsonb;
  v_files text[] := '{}';
  v_unused text[] := '{}';
  v_cv_paths text[] := '{}';
BEGIN
  IF p_actor_id IS NULL OR p_id IS NULL OR p_kind IS NULL
     OR p_kind NOT IN ('property', 'service') THEN
    RAISE EXCEPTION 'invalid_listing_delete' USING ERRCODE = '22023';
  END IF;

  -- Text-queue writers take this lock before a listing's rows (C20): same order.
  IF NOT p_dry_run THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('sms_dispatch_claim', 19002));
  END IF;

  IF p_kind = 'property' THEN
    SELECT p.owner_id,
           coalesce((p.is_vip OR p.is_super_vip) AND (p.vip_expires_at IS NULL OR p.vip_expires_at > now()), false)
           OR coalesce(p.discount_percent > 0 AND (p.discount_expires_at IS NULL OR p.discount_expires_at > now()), false)
      INTO v_owner, v_promotion
      FROM public.properties p WHERE p.id = p_id FOR UPDATE;
  ELSE
    SELECT s.owner_id,
           coalesce((s.is_vip OR s.is_super_vip) AND (s.vip_expires_at IS NULL OR s.vip_expires_at > now()), false)
           OR coalesce(s.discount_percent > 0 AND (s.discount_expires_at IS NULL OR s.discount_expires_at > now()), false)
      INTO v_owner, v_promotion
      FROM public.services s WHERE s.id = p_id FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF v_owner <> p_actor_id AND NOT EXISTS (
    SELECT 1 FROM public.profiles pr WHERE pr.id = p_actor_id AND pr.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'not_listing_owner' USING ERRCODE = '42501';
  END IF;

  IF p_kind = 'property' THEN
    SELECT count(*),
           count(*) FILTER (WHERE b.status <> 'cancelled' AND b.check_out >= v_today)
      INTO v_bookings, v_upcoming
      FROM public.manual_bookings b WHERE b.property_id = p_id;
    SELECT count(*) INTO v_call_outs
      FROM public.cleaning_tasks t
     WHERE t.property_id = p_id
       AND t.status IN ('pending', 'accepted', 'cancellation_requested', 'in_progress');
  ELSE
    SELECT count(*) INTO v_applications
      FROM public.job_applications a WHERE a.service_id = p_id;
  END IF;

  v_impact := jsonb_build_object(
    'bookings', v_bookings,
    'upcomingBookings', v_upcoming,
    'openCallOuts', v_call_outs,
    'jobApplications', v_applications,
    'promotion', v_promotion
  );

  IF p_dry_run THEN
    RETURN jsonb_build_object('impact', v_impact);
  END IF;

  -- Collected before the delete: the rows that name these files cascade away.
  IF p_kind = 'property' THEN
    SELECT coalesce(array_agg(DISTINCT f.url), '{}') INTO v_files
      FROM (
        SELECT unnest(p.photos) AS url FROM public.properties p WHERE p.id = p_id
        UNION ALL SELECT p.construction_image_url FROM public.properties p WHERE p.id = p_id
        UNION ALL SELECT jsonb_path_query(p.hotel_rooms, '$[*].photos[*]') #>> '{}'
                    FROM public.properties p WHERE p.id = p_id
        UNION ALL SELECT unnest(u.photos) FROM public.project_updates u WHERE u.property_id = p_id
        UNION ALL SELECT u.video_url FROM public.project_updates u WHERE u.property_id = p_id
      ) f
     WHERE f.url LIKE '%/storage/v1/object/%';
  ELSE
    SELECT coalesce(array_agg(DISTINCT f.url), '{}') INTO v_files
      FROM (
        SELECT unnest(s.photos) AS url FROM public.services s WHERE s.id = p_id
        UNION ALL SELECT s.menu_url FROM public.services s WHERE s.id = p_id
        UNION ALL SELECT m.photo_url FROM public.service_menu_items m WHERE m.service_id = p_id
        UNION ALL SELECT jsonb_path_query(s.menu, 'strict $.** ? (@.type() == "string")') #>> '{}'
                    FROM public.services s WHERE s.id = p_id
      ) f
     WHERE f.url LIKE '%/storage/v1/object/%';
    SELECT coalesce(array_agg(a.cv_path), '{}') INTO v_cv_paths
      FROM public.job_applications a
     WHERE a.service_id = p_id AND a.cv_path IS NOT NULL;
  END IF;

  -- A text still waiting about one of this listing's stays must not go out.
  IF p_kind = 'property' THEN
    UPDATE public.sms_outbound o
       SET status = 'failed', dispatch_claim_token = NULL, dispatch_claimed_at = NULL,
           provider_response = coalesce(o.provider_response, '{}'::jsonb)
             || jsonb_build_object('cancelled', 'listing_deleted')
     WHERE o.status = 'approved' AND o.charged_at IS NULL AND o.send_started_at IS NULL
       AND (o.dispatch_claimed_at IS NULL OR o.dispatch_claimed_at < now() - interval '15 minutes')
       AND (
         o.source_manual_booking_id IN (SELECT b.id FROM public.manual_bookings b WHERE b.property_id = p_id)
         OR o.source_booking_id IN (SELECT b.id FROM public.bookings b WHERE b.property_id = p_id)
         OR o.price_drop_event_id IN (SELECT e.id FROM public.sale_price_drop_events e WHERE e.property_id = p_id)
       );
  END IF;

  -- An edit still waiting for review has nothing left to edit.
  UPDATE public.content_change_requests c
     SET status = 'withdrawn', withdrawn_at = now()
   WHERE c.status = 'pending' AND c.target_type = p_kind AND c.target_id = p_id;

  IF p_kind = 'property' THEN
    DELETE FROM public.properties p WHERE p.id = p_id;
  ELSE
    DELETE FROM public.services s WHERE s.id = p_id;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_deleted' USING ERRCODE = '55000';
  END IF;

  -- Keep a file any remaining row still names. Compared by <bucket>/<path>,
  -- so a URL stored against an older project host still counts.
  SELECT coalesce(array_agg(f.url), '{}') INTO v_unused
    FROM (
      SELECT u.url, substring(u.url FROM '/storage/v1/object/(?:public|sign)/([^?#]+)') AS obj
        FROM unnest(v_files) AS u(url)
    ) f
   WHERE f.obj IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.properties p
                      WHERE position(f.obj IN concat_ws(' ', array_to_string(p.photos, ' '),
                              p.construction_image_url, p.hotel_rooms::text)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.services s
                      WHERE position(f.obj IN concat_ws(' ', array_to_string(s.photos, ' '),
                              s.menu_url, s.menu::text)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.service_menu_items m
                      WHERE position(f.obj IN coalesce(m.photo_url, '')) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.project_updates u
                      WHERE position(f.obj IN concat_ws(' ', array_to_string(u.photos, ' '), u.video_url)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.profiles pr
                      WHERE position(f.obj IN coalesce(pr.avatar_url, '')) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.organizations o
                      WHERE position(f.obj IN concat_ws(' ', o.logo_url, o.cover_url)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.ads a
                      WHERE position(f.obj IN coalesce(a.banner_url, '')) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.landing_banners l
                      WHERE position(f.obj IN concat_ws(' ', l.image_url, l.video_url, l.video_poster_url)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.blog_posts b
                      WHERE position(f.obj IN concat_ws(' ', b.image_url, b.video_url, b.video_poster_url,
                              b.content, b.content_en, b.content_ru)) > 0)
     AND NOT EXISTS (SELECT 1 FROM public.content_change_requests c
                      WHERE c.status = 'pending' AND position(f.obj IN c.proposed_values::text) > 0);

  RETURN jsonb_build_object(
    'deleted', p_id,
    'ownerId', v_owner,
    'impact', v_impact,
    'files', to_jsonb(v_unused),
    'cvPaths', to_jsonb(v_cv_paths)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_listing(uuid, text, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_listing(uuid, text, uuid, boolean) TO service_role;

REVOKE DELETE ON public.properties, public.services FROM authenticated;
