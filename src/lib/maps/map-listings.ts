// Every listing a home map draws when it opens (C67): what GET /api/map-listings
// answers, and how a row becomes a pin. The home's own rows are a short teaser
// (8 rentals + 4 hotels, 4 sales), so a map built from them showed 8 of 130
// rentals on prod; the full list is read when a map is actually opened, not
// shipped in the home page's HTML (it is the most-visited page, and "/" is
// prefetched by every other page).
//
// Pure and dependency-free so scripts/unit can import it directly: the
// listing's position is a parameter (lib/zones/types.ts:listingMapPoint).

export const MAP_LISTINGS_PATH = "/api/map-listings";

/** One public listing as /api/map-listings sends it: the columns a pin needs. */
export interface MapListing {
  id: string;
  title: string;
  location: string | null;
  location_lat: number | null;
  location_lng: number | null;
  price_per_night: number | null;
  sale_price: number | null;
  sale_price_gel: number | null;
  sale_price_currency: string | null;
  is_for_sale: boolean | null;
  is_vip: boolean | null;
  is_super_vip: boolean | null;
  /** The first photo only: the pin's card shows one. */
  photo: string | null;
}

/** Structurally a MapProperty (components/maps/BakurianiMap.tsx). */
export interface MapListingPin {
  id: string;
  title: string;
  price?: number;
  sale?: {
    sale_price: number | null;
    sale_price_gel: number | null;
    sale_price_currency: string | null;
  };
  lat: number;
  lng: number;
  approximate?: boolean;
  isVip: boolean;
  isSuperVip: boolean;
  photo?: string;
}

export type MapListingPoint = {
  lat: number;
  lng: number;
  approximate: boolean;
} | null;

/**
 * The pins of one map: a rent map draws every rental (hotels included, as on
 * /apartments), a sale map every sale. A listing with no place (`pointOf`
 * answers null) is left out; the order the API sent (SUPER VIP, VIP, newest) is
 * kept, which is also the order the phone preview fills its URL in.
 */
export function mapListingPins(
  listings: MapListing[],
  mode: "rent" | "sale",
  pointOf: (listing: MapListing) => MapListingPoint,
): MapListingPin[] {
  const pins: MapListingPin[] = [];
  for (const row of listings) {
    if (Boolean(row.is_for_sale) !== (mode === "sale")) continue;
    const point = pointOf(row);
    if (!point) continue;
    pins.push({
      id: row.id,
      title: row.title,
      // A sale's pin carries the price columns (C54), anything else lari; a
      // rental with no price gets the pin glyph, not "0 ₾".
      ...(mode === "sale"
        ? {
            sale: {
              sale_price: row.sale_price,
              sale_price_gel: row.sale_price_gel,
              sale_price_currency: row.sale_price_currency,
            },
          }
        : row.price_per_night != null
          ? { price: Number(row.price_per_night) }
          : {}),
      lat: point.lat,
      lng: point.lng,
      ...(point.approximate ? { approximate: true } : {}),
      isVip: row.is_vip ?? false,
      isSuperVip: row.is_super_vip ?? false,
      photo: row.photo ?? undefined,
    });
  }
  return pins;
}
