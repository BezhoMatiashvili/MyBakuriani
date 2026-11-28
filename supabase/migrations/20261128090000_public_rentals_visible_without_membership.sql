-- 20261128090000_public_rentals_visible_without_membership.sql
--
-- Owner's decision 2026-11-28 (contract C31): a published rental stays public
-- after its owner's season ends, and one whose owner never bought a season is
-- public too. The admin dashboard counted 29 active rentals while /apartments
-- showed 9. A season is still needed to POST a rental
-- (enforce_private_rental_membership, unchanged). This replaces the visibility
-- half of 20261004120000.
--
-- GENERATED, not retyped: the SELECT below is copied by script from
-- 20261127150000 (the live text); only the WHERE loses its membership
-- condition. Columns keep name, type and order, so CREATE OR REPLACE is valid
-- and the SELECT grants stay. An inactive company's listing stays hidden.
--
-- Prod: after 20261127150000, which re-creates this view WITH the condition.

SET LOCAL search_path = public;

DO $guard$
BEGIN
  IF strpos(pg_get_viewdef('public.public_properties'::regclass), 'is_foreign_phone') = 0 THEN
    RAISE EXCEPTION 'public_properties is not 20261127150000''s: apply that first'
      USING ERRCODE = '55000';
  END IF;
END
$guard$;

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
  WHERE ((pr.status = 'active'::listing_status) AND ((pr.organization_id IS NULL) OR (o.id IS NOT NULL)));

NOTIFY pgrst, 'reload schema';
