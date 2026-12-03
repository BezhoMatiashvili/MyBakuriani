/**
 * An uploader's public listings (C68): the path of their page, which rows it
 * lists (and the detail pages count), the card each row is shown as, and the
 * one order they appear in.
 *
 * Pure (no `@/` imports): unit-tested from scripts/unit/uploader-listings.test.mjs.
 */

import { isSeedListingId } from "./seo/sitemap";

export const UPLOADER_SEGMENT = "user";

/** The public page of one uploader's listings (locale-less). */
export function uploaderPath(ownerId: string): string {
  return `/${UPLOADER_SEGMENT}/${encodeURIComponent(ownerId)}`;
}

export type ListingRef = { kind: "property" | "service"; id: string };

/**
 * The listings an uploader's page shows and a detail page counts: the rows of
 * public_owner_listing_ids without QA seed listings (left out of every public
 * list, as RelatedListings and the sitemap do).
 */
export function publicListingRefs(
  rows: { kind: string; id: string }[] | null | undefined,
): ListingRef[] {
  return (rows ?? []).filter(
    (r): r is ListingRef =>
      (r.kind === "property" || r.kind === "service") &&
      !isSeedListingId(r.id),
  );
}

/** The detail route a row belongs to (as propertyViewUrl / serviceViewUrl). */
export type UploaderCardKind =
  | "apartments"
  | "hotels"
  | "sales"
  | "food"
  | "services"
  | "entertainment"
  | "transport"
  | "employment";

const SERVICE_KINDS = new Set(["food", "entertainment", "transport", "employment"]);

export function propertyCardKind(row: {
  is_for_sale?: boolean | null;
  type?: string | null;
}): "apartments" | "hotels" | "sales" {
  if (row.is_for_sale) return "sales";
  return row.type === "hotel" ? "hotels" : "apartments";
}

export function serviceCardKind(row: {
  category?: string | null;
}): Exclude<UploaderCardKind, "apartments" | "hotels" | "sales"> {
  const category = row.category ?? "";
  return SERVICE_KINDS.has(category)
    ? (category as "food" | "entertainment" | "transport" | "employment")
    : "services";
}

type Sortable = {
  id: string;
  created_at: string | null;
  is_vip?: boolean | null;
  is_super_vip?: boolean | null;
};

const tier = (r: Sortable) => (r.is_super_vip ? 2 : r.is_vip ? 1 : 0);
const time = (value: string | null) => (value ? Date.parse(value) || 0 : 0);

/** SUPER VIP, then VIP, then newest, then id: every public list's order (C65). */
export function compareListings(a: Sortable, b: Sortable): number {
  return (
    tier(b) - tier(a) ||
    time(b.created_at) - time(a.created_at) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}
