-- An uploader's public listings, for the public "ბეჟო (3)" link on listing
-- detail pages and its page /user/<owner id> (2026-12-03, contract C68).
--
-- The anon-readable listing reads (public_properties, public_services) carry no
-- owner column, so a visitor cannot group listings by uploader. These two
-- functions do it on the server only: service_role, INVOKER, empty search_path
-- (C34), like search_blocked_property_ids (C4). Each joins the base table only
-- to learn the owner of a row that is ALREADY in its public read, so a pending,
-- blocked or hidden listing is never named or counted (C31).
--
-- Owner ids are not secret (public_listing_profiles lists them for anon, and an
-- owner's photo URLs start with that id); what stays server-side is the mapping
-- from a listing to its owner.

-- Every public listing of one owner, both kinds. Unordered: the app sorts
-- (SUPER VIP, VIP, newest, id; C65) and leaves out QA seed rows.
CREATE FUNCTION public.public_owner_listing_ids(p_owner uuid)
 RETURNS TABLE (kind text, id uuid)
 LANGUAGE sql
 STABLE
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
  SELECT 'property'::text, pp.id
  FROM public.public_properties pp
  JOIN public.properties pr ON pr.id = pp.id
  WHERE pr.owner_id = p_owner
  UNION ALL
  SELECT 'service'::text, ps.id
  FROM public.public_services ps
  JOIN public.services s ON s.id = ps.id
  WHERE s.owner_id = p_owner
$function$;

-- The owner of one listing, only while that listing is public; else NULL.
CREATE FUNCTION public.public_listing_owner(p_kind text, p_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
  SELECT pr.owner_id
  FROM public.public_properties pp
  JOIN public.properties pr ON pr.id = pp.id
  WHERE p_kind = 'property' AND pp.id = p_id
  UNION ALL
  SELECT s.owner_id
  FROM public.public_services ps
  JOIN public.services s ON s.id = ps.id
  WHERE p_kind = 'service' AND ps.id = p_id
  LIMIT 1
$function$;

REVOKE ALL ON FUNCTION public.public_owner_listing_ids(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_owner_listing_ids(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.public_listing_owner(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_listing_owner(text, uuid) TO service_role;
