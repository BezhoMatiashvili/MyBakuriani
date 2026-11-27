-- Foreign (international) contact numbers (C56). A contact field may now hold a
-- number written with its country code: it is saved, called and opened in
-- WhatsApp, never texted or signed in with (sms_canonical_ge_phone is
-- unchanged). Every function and view below is its live definition with only
-- the foreign branch added.
--
-- Only loosens what is accepted, so it goes BEFORE the app. On a project whose
-- public_properties / public_services differ, rebuild the two views from that
-- project's live definitions first.

-- 1. The one SQL copy of the rule, same pattern as number.ts:isForeignPhone:
--    not Georgia's +995, and not "+5" and 8 digits (the SMS code drops the "+"
--    and would text that as a Georgian mobile).
CREATE OR REPLACE FUNCTION public.is_foreign_phone(p text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path TO ''
AS $$
  SELECT coalesce(p ~ '^\+(?!995)(?!5\d{8}$)[1-9]\d{6,14}$', false)
$$;

REVOKE ALL ON FUNCTION public.is_foreign_phone(text) FROM PUBLIC;
-- anon too: the public views below call it as the querying role.
GRANT EXECUTE ON FUNCTION public.is_foreign_phone(text)
  TO anon, authenticated, service_role;

-- 2. The phone triggers of renter_guests, renter_cleaners, manual_bookings,
--    leads, cleaner_profiles (phone, whatsapp) and cleaner_manual_tasks.
CREATE OR REPLACE FUNCTION public.validate_ge_phone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  col text := TG_ARGV[0];
  val text := row_to_json(NEW) ->> col;
BEGIN
  IF val IS NOT NULL AND val <> '' AND val !~ '^(\+995)?5\d{8}$'
    AND NOT public.is_foreign_phone(val) THEN
    RAISE EXCEPTION 'Invalid phone format for %.%: %', TG_TABLE_NAME, col, val
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. The matching key of two contact numbers. A foreign number is its own key:
--    its last 9 digits can be a Georgian number's, which would link or
--    blacklist the wrong person. (No index depends on this function.)
CREATE OR REPLACE FUNCTION public.normalize_ge_phone(p text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN public.is_foreign_phone(regexp_replace(p, '[\s().-]', '', 'g'))
      THEN regexp_replace(p, '[\s().-]', '', 'g')
    WHEN length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) < 9 THEN NULL
    ELSE right(
      regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^995', ''),
      9
    )
  END;
$function$;

-- 4. Blacklisting by hand: accept a foreign number and store it as it is.
CREATE OR REPLACE FUNCTION public.add_renter_guest_to_blacklist(p_name text, p_phone text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
RETURNS public.renter_guest_blacklist_result
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_owner UUID := auth.uid();
  v_name TEXT := NULLIF(btrim(p_name), '');
  v_phone TEXT := NULLIF(btrim(p_phone), '');
  v_phone_key TEXT;
  v_guest public.renter_guests%ROWTYPE;
  v_was_already_blacklisted BOOLEAN := FALSE;
BEGIN
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'ავტორიზაცია საჭიროა' USING ERRCODE = '42501';
  END IF;

  IF v_name IS NULL THEN
    RAISE EXCEPTION 'სტუმრის სახელი აუცილებელია' USING ERRCODE = '22023';
  END IF;

  IF v_phone IS NOT NULL AND v_phone !~ '^(\+995)?5[0-9]{8}$'
    AND NOT public.is_foreign_phone(v_phone) THEN
    RAISE EXCEPTION 'ტელეფონის ნომერი არასწორია' USING ERRCODE = '23514';
  END IF;

  v_phone_key := normalize_ge_phone(v_phone);

  IF v_phone_key IS NOT NULL THEN
    -- Serialize concurrent manual blacklist submissions for the same renter and
    -- phone. Existing legacy duplicates are resolved using the same stable
    -- oldest-first rule as ensure_renter_guest.
    PERFORM pg_advisory_xact_lock(
      hashtextextended(v_owner::TEXT || ':' || v_phone_key, 0)
    );

    SELECT * INTO v_guest
    FROM public.renter_guests
    WHERE owner_id = v_owner
      AND normalize_ge_phone(phone) = v_phone_key
    ORDER BY created_at NULLS LAST, id
    LIMIT 1;

    IF FOUND THEN
      v_was_already_blacklisted := v_guest.blacklisted;

      IF NOT v_guest.blacklisted THEN
        UPDATE public.renter_guests
        SET blacklisted = TRUE,
            updated_at = now()
        WHERE id = v_guest.id
          AND owner_id = v_owner
        RETURNING * INTO v_guest;
      END IF;

      RETURN (v_guest, v_was_already_blacklisted)::public.renter_guest_blacklist_result;
    END IF;
  END IF;

  INSERT INTO public.renter_guests (
    owner_id,
    name,
    phone,
    note,
    blacklisted
  )
  VALUES (
    v_owner,
    v_name,
    CASE
      WHEN v_phone_key IS NULL THEN NULL
      WHEN public.is_foreign_phone(v_phone_key) THEN v_phone_key
      ELSE '+995' || v_phone_key
    END,
    NULLIF(btrim(p_note), ''),
    TRUE
  )
  RETURNING * INTO v_guest;

  RETURN (v_guest, FALSE)::public.renter_guest_blacklist_result;
END;
$function$;

-- 5. Profile self-service: a foreign phone is a valid phone.
CREATE OR REPLACE FUNCTION public.self_service_update_profile(p_actor_id uuid, p_values jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_profile public.profiles%rowtype;
  v_cleaner public.cleaner_profiles%rowtype;
  v_key text;
  v_allowed text[] := array[
    'display_name','phone','avatar_url','profile_type','personal_id',
    'whatsapp_enabled','notification_prefs','marketing_sms_consent','cleaner_profile'
  ];
  v_profile_values jsonb;
  v_cleaner_values jsonb;
  v_set text;
BEGIN
  IF p_actor_id is null or jsonb_typeof(p_values) <> 'object' then
    raise exception 'invalid_self_service_profile_payload' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_actor_id) then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;
  for v_key in select jsonb_object_keys(p_values) loop
    if not v_key = any(v_allowed) then
      raise exception 'self_service_profile_field_not_allowed: %', v_key using errcode = '42501';
    end if;
  end loop;
  if p_values ? 'display_name' and jsonb_typeof(p_values -> 'display_name') <> 'null' then
    if jsonb_typeof(p_values -> 'display_name') <> 'string'
      or length(trim(p_values ->> 'display_name')) = 0
      or length(p_values ->> 'display_name') > 100 then
      raise exception 'invalid_display_name' using errcode = '22023';
    end if;
  end if;
  if p_values ? 'phone' and jsonb_typeof(p_values -> 'phone') <> 'null' then
    if jsonb_typeof(p_values -> 'phone') <> 'string'
      or (public.sms_canonical_ge_phone(p_values ->> 'phone') is null
        and not public.is_foreign_phone(p_values ->> 'phone')) then
      raise exception 'invalid_phone' using errcode = '22023';
    end if;
  end if;
  if p_values ? 'profile_type'
    and (p_values ->> 'profile_type') not in ('personal', 'company') then
    raise exception 'invalid_profile_type' using errcode = '22023';
  end if;
  if p_values ? 'marketing_sms_consent'
    and jsonb_typeof(p_values -> 'marketing_sms_consent') not in ('boolean', 'null') then
    raise exception 'invalid_marketing_sms_consent' using errcode = '22023';
  end if;
  if p_values ? 'notification_prefs' then
    if jsonb_typeof(p_values -> 'notification_prefs') <> 'object'
       or exists (
         select 1 from jsonb_object_keys(p_values -> 'notification_prefs') k
         where k not in ('new_request', 'add_favorite', 'monthly_report')
       )
       or exists (
         select 1 from jsonb_each(p_values -> 'notification_prefs') e
         where jsonb_typeof(e.value) <> 'boolean'
       ) then
      raise exception 'invalid_notification_prefs' using errcode = '22023';
    end if;
  end if;
  if p_values ? 'cleaner_profile' and (
    jsonb_typeof(p_values -> 'cleaner_profile') <> 'object' or exists (
      select 1 from jsonb_object_keys(p_values -> 'cleaner_profile') k
      where k not in ('first_name','last_name','personal_number','address','phone','whatsapp')
    )
  ) then
    raise exception 'invalid_cleaner_profile' using errcode = '22023';
  end if;

  v_profile_values := p_values - 'cleaner_profile';
  if v_profile_values ? 'notification_prefs' then
    select notification_prefs into v_profile_values
      from public.profiles where id = p_actor_id for update;
    v_profile_values := (p_values - array['cleaner_profile','notification_prefs'])
      || jsonb_build_object('notification_prefs',
        coalesce(v_profile_values, '{}'::jsonb) || (p_values -> 'notification_prefs'));
  end if;
  select string_agg(format('%1$I = (jsonb_populate_record(NULL::public.profiles, $1)).%1$I', k), ', ')
    into v_set
  from jsonb_object_keys(v_profile_values) k
  where k = any(array[
    'display_name','phone','avatar_url','profile_type','personal_id',
    'whatsapp_enabled','notification_prefs','marketing_sms_consent'
  ]);
  if v_set is not null then
    execute format('update public.profiles set %s where id = $2 returning *', v_set)
      into v_profile using v_profile_values, p_actor_id;
  else
    select * into v_profile from public.profiles where id = p_actor_id;
  end if;

  if p_values ? 'cleaner_profile' then
    v_cleaner_values := p_values -> 'cleaner_profile';
    insert into public.cleaner_profiles(id) values (p_actor_id) on conflict (id) do nothing;
    select string_agg(format('%1$I = (jsonb_populate_record(NULL::public.cleaner_profiles, $1)).%1$I', k), ', ')
      into v_set
    from jsonb_object_keys(v_cleaner_values) k
    where k = any(array['first_name','last_name','personal_number','address','phone','whatsapp']);
    if v_set is not null then
      execute format('update public.cleaner_profiles set %s where id = $2 returning *', v_set)
        into v_cleaner using v_cleaner_values, p_actor_id;
    end if;
  end if;
  return jsonb_build_object('profile', to_jsonb(v_profile), 'cleaner_profile', to_jsonb(v_cleaner));
end;
$function$;

-- 6. has_whatsapp: also a foreign number (number.ts:hasValidWhatsapp). Only
--    that column changes.
CREATE OR REPLACE VIEW public.public_properties
  WITH (security_barrier = true, security_invoker = false)
  AS SELECT pr.id,
    pr.type,
    pr.title,
    pr.description,
    pr.location,
    pr.location_lat,
    pr.location_lng,
        CASE
            WHEN pr.cadastral_code_public THEN pr.cadastral_code
            ELSE NULL::text
        END AS cadastral_code,
    pr.area_sqm,
    pr.rooms,
    pr.bathrooms,
    pr.capacity,
    pr.price_per_night,
    pr.sale_price,
    pr.currency,
    pr.amenities,
    pr.photos,
    (pr.is_vip AND ((pr.vip_expires_at IS NULL) OR (pr.vip_expires_at > now()))) AS is_vip,
    (pr.is_super_vip AND ((pr.vip_expires_at IS NULL) OR (pr.vip_expires_at > now()))) AS is_super_vip,
    pr.vip_expires_at,
    pr.discount_percent,
    pr.views_count,
    pr.house_rules,
    pr.min_booking_days,
    pr.is_for_sale,
    pr.roi_percent,
    pr.construction_status,
    pr.developer,
    pr.created_at,
    pr.updated_at,
    pr.cleaning_fee,
    pr.distance_to_slope_m,
    pr.hotel_stars,
    pr.numeric_rating,
    pr.room_type,
    pr.is_b2b_partner,
    pr.renovation_status,
    pr.completion_year,
    pr.progress_note,
    pr.progress_note_updated_at,
    pr.construction_progress_percent,
    pr.units_total,
    pr.units_sold,
    pr.units_reserved,
    pr.construction_stages,
    pr.registration_readiness,
    pr.roi_percent_max,
    pr.construction_image_url,
    pr.organization_id,
    pr.discount_expires_at,
    p.display_name AS profile_display_name,
    p.avatar_url AS profile_avatar_url,
    p.is_verified AS profile_is_verified,
    o.brand_name AS organization_brand_name,
    o.logo_url AS organization_logo_url,
    o.verified_at AS organization_verified_at,
    o.company_type AS organization_company_type,
    ((regexp_replace(COALESCE(pr.whatsapp, ''::text), '[^0-9]'::text, ''::text, 'g'::text) ~ '^(995)?5[0-9]{8}$'::text) OR public.is_foreign_phone(regexp_replace(pr.whatsapp, '[\s().-]'::text, ''::text, 'g'::text))) AS has_whatsapp,
    (EXISTS ( SELECT 1
           FROM ownership_verifications ov
          WHERE ((ov.property_id = pr.id) AND (ov.status = 'approved'::text) AND (ov.owner_id = pr.owner_id)))) AS ownership_verified,
    pr.hotel_rooms,
    pr.sale_price_gel,
    pr.sale_price_currency,
    pr.listing_number
   FROM ((properties pr
     LEFT JOIN profiles p ON ((p.id = pr.owner_id)))
     LEFT JOIN organizations o ON (((o.id = pr.organization_id) AND (o.status = 'active'::text))))
  WHERE ((pr.status = 'active'::listing_status) AND ((pr.organization_id IS NULL) OR (o.id IS NOT NULL)) AND (COALESCE(pr.is_for_sale, false) OR (EXISTS ( SELECT 1
           FROM user_subscriptions s
          WHERE ((s.user_id = pr.owner_id) AND (s.status = 'active'::text) AND (s.starts_at <= now()) AND (s.expires_at > now()))))));

CREATE OR REPLACE VIEW public.public_services
  WITH (security_barrier = true, security_invoker = false)
  AS SELECT s.id,
    s.category,
    s.title,
    s.description,
    s.price,
    s.price_unit,
    s.currency,
    s.photos,
    s.location,
    s.schedule,
    s.discount_percent,
    (s.is_vip AND ((s.vip_expires_at IS NULL) OR (s.vip_expires_at > now()))) AS is_vip,
    s.views_count,
    s.driver_name,
    s.vehicle_capacity,
    s.route,
    s.cuisine_type,
    s.has_delivery,
    s.operating_hours,
    s.menu,
    s."position",
    s.salary_range,
    s.experience_required,
    s.employment_schedule,
    s.created_at,
    s.updated_at,
    s.is_new,
    s.avg_check,
    s.menu_url,
    s.has_kids_area,
    s.has_lounge,
    s.has_live_music,
    s.employment_type,
    s.work_schedule,
    s.salary_type,
    s.salary_min,
    s.salary_max,
    s.salary_daily,
    s.accommodation,
    s.meals,
    s.requirements,
    s.languages,
    s.service_field,
    s.provider_name,
    s.rating,
    s.reviews_count,
    s.safety_notes,
    s.activity_type,
    s.activity_category,
    s.duration,
    s.age_min,
    s.good_for,
    s.coords,
    s.restaurant_type,
    (s.is_super_vip AND ((s.vip_expires_at IS NULL) OR (s.vip_expires_at > now()))) AS is_super_vip,
    s.vip_expires_at,
    s.menu_views_count,
    s.vehicle_color,
    s.features,
    s.route_pricing,
    s.discount_expires_at,
    p.display_name AS profile_display_name,
    p.avatar_url AS profile_avatar_url,
    p.is_verified AS profile_is_verified,
    ((regexp_replace(COALESCE(s.whatsapp, ''::text), '[^0-9]'::text, ''::text, 'g'::text) ~ '^(995)?5[0-9]{8}$'::text) OR public.is_foreign_phone(regexp_replace(s.whatsapp, '[\s().-]'::text, ''::text, 'g'::text))) AS has_whatsapp,
        CASE
            WHEN (s.category = 'food'::service_category) THEN (((COALESCE(s.discount_percent, 0) > 0) AND ((s.discount_expires_at IS NULL) OR (s.discount_expires_at > now()))) OR (EXISTS ( SELECT 1
               FROM service_menu_items mi
              WHERE ((mi.service_id = s.id) AND (COALESCE(mi.discount_percent, 0) > 0) AND ((mi.discount_expires_at IS NULL) OR (mi.discount_expires_at > now()))))))
            ELSE ((COALESCE(s.discount_percent, 0) > 0) AND ((s.discount_expires_at IS NULL) OR (s.discount_expires_at > now())))
        END AS has_active_discount,
    s.vehicle_make,
    s.transport_type,
    s.routes,
    s.equipment,
    ( SELECT max(mi.discount_percent) AS max
           FROM service_menu_items mi
          WHERE ((mi.service_id = s.id) AND (COALESCE(mi.discount_percent, 0) > 0) AND ((mi.discount_expires_at IS NULL) OR (mi.discount_expires_at > now())))) AS best_active_menu_item_discount_percent,
    (EXISTS ( SELECT 1
           FROM ownership_verifications ov
          WHERE ((ov.service_id = s.id) AND (ov.status = 'approved'::text) AND (ov.owner_id = s.owner_id)))) AS ownership_verified,
    s.listing_number
   FROM (services s
     LEFT JOIN profiles p ON ((p.id = s.owner_id)))
  WHERE (s.status = 'active'::listing_status);

NOTIFY pgrst, 'reload schema';
