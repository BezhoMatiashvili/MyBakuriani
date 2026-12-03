/**
 * The admin Listings page's search and category filter. A listing ID or a full
 * phone number picks out a person, and the answer is everything that person
 * uploaded; any other text filters the rows themselves.
 *
 * Pure (no `@/` imports): unit-tested from scripts/unit/admin-listing-search.test.mjs.
 */

import { parseListingNumber, stripListingIdPrefix } from "./listing-number";
import { toDialE164 } from "./utils/number";

export const CATEGORY_VALUES = [
  "all",
  "property",
  "transport",
  "services",
  "food",
  "entertainment",
  "employment",
] as const;

export type ListingCategory = (typeof CATEGORY_VALUES)[number];

// The service categories each dropdown value shows ("all" and "property" are
// decided by the row's kind).
const SERVICE_CATEGORY_MAP: Record<
  Exclude<ListingCategory, "all" | "property">,
  string[]
> = {
  transport: ["transport"],
  services: ["cleaning", "handyman"],
  food: ["food"],
  entertainment: ["entertainment"],
  employment: ["employment"],
};

export function inCategory(
  row: { kind: "property" | "service"; category?: string },
  category: ListingCategory,
): boolean {
  if (category === "all") return true;
  if (category === "property") return row.kind === "property";
  return (
    row.kind === "service" &&
    SERVICE_CATEGORY_MAP[category].includes(row.category ?? "")
  );
}

/** Query key of the Listings page's owner filter (`?owner=<profile id>`). */
export const OWNER_PARAM = "owner";

/** The Listings page narrowed to everything one account uploaded. */
export function ownerListingsPath(ownerId: string): string {
  return `/dashboard/admin/listings?${OWNER_PARAM}=${encodeURIComponent(ownerId)}`;
}

/** Only the rows one account uploaded; no owner (null or empty) keeps every row. */
export function filterByOwner<T extends { owner_id: string }>(
  rows: T[],
  ownerId: string | null,
): T[] {
  if (!ownerId) return rows;
  const owner = ownerId.toLowerCase();
  return rows.filter((r) => r.owner_id.toLowerCase() === owner);
}

export type SearchableListing = {
  id: string;
  owner_id: string;
  listing_number: number | null;
  title: string;
  /** The listing's own contact phone. */
  phone: string | null;
  /** The account that uploaded it. */
  owner: { display_name: string; phone: string | null } | null;
};

// Only text made of phone characters is read as a number: toDialE164 would
// otherwise pick the digits out of any title.
const PHONE_CHARACTERS = /^\+?[\d\s().-]+$/;

/** The whole number a query names (never a part of one, never cut), else null. */
function queryPhone(query: string): string | null {
  if (!PHONE_CHARACTERS.test(query)) return null;
  // "00 44 …" is a foreign number too; "00995…" is already read as Georgian.
  return toDialE164(query.replace(/^00(?!995)/, "+"));
}

export function searchListings<T extends SearchableListing>(
  rows: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;

  const ownedBy = (owners: Set<string>) =>
    rows.filter((r) => owners.has(r.owner_id));

  const number = parseListingNumber(q);
  const named = rows.find(
    (r) =>
      r.id.toLowerCase() === q ||
      (number !== null && r.listing_number === number),
  );
  if (named) return ownedBy(new Set([named.owner_id]));

  const phone = queryPhone(q);
  if (phone) {
    const owners = new Set(
      rows
        .filter(
          (r) =>
            toDialE164(r.owner?.phone) === phone ||
            toDialE164(r.phone) === phone,
        )
        .map((r) => r.owner_id),
    );
    if (owners.size > 0) return ownedBy(owners);
  }

  return rows.filter(
    (r) =>
      r.id.toLowerCase().includes(q) ||
      (r.listing_number != null &&
        String(r.listing_number).includes(stripListingIdPrefix(q))) ||
      r.title.toLowerCase().includes(q) ||
      (r.owner?.display_name ?? "").toLowerCase().includes(q),
  );
}
