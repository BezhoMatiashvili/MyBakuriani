import { createPublicClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/data/fetchAllRows";
import { withRetry } from "@/lib/with-timeout";
import type { MapListing } from "@/lib/maps/map-listings";

export const runtime = "nodejs";
export const revalidate = 60;

// Every public listing with the columns a map pin needs (C67), read when a home
// map is opened (lib/maps/useAllListingPins.ts). Not a teaser: every row, in
// batches (C63), SUPER VIP, then VIP, then newest (C65). The listings with no pin
// of their own are included: the client places them at the centre of their zone.
export async function GET() {
  try {
    const db = createPublicClient();
    const rows = await fetchAllRows((from, to) =>
      withRetry(() =>
        db
          .from("public_properties")
          .select(
            "id, title, location, photos, location_lat, location_lng, price_per_night, sale_price, sale_price_gel, sale_price_currency, is_for_sale, is_vip, is_super_vip",
          )
          .order("is_super_vip", { ascending: false })
          .order("is_vip", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
    );
    const listings: MapListing[] = rows.map(({ photos, ...row }) => ({
      ...row,
      photo: photos?.[0] ?? null,
    }));
    return Response.json(
      { listings },
      {
        // Like /api/zones: the browser and CDN reuse it for a minute.
        headers: {
          "Cache-Control": "public, max-age=60, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    console.error("GET /api/map-listings failed", error);
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}
