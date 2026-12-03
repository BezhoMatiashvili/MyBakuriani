import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  PROPERTY_COLUMNS,
  SERVICE_COLUMNS,
} from "@/components/seo/RelatedListings";
import { fetchAllRows } from "@/lib/data/fetchAllRows";
import {
  PUBLIC_LISTING_REVALIDATE_S,
  listingTag,
} from "@/lib/data/getCachedPublicListing";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/server";
import {
  compareListings,
  publicListingRefs,
  type ListingRef,
} from "@/lib/uploader-listings";
import { isUuid } from "@/lib/utils/uuid";

// An uploader's public listings (C68). The public reads carry no owner column,
// so the listing → owner mapping runs here, with the service role, through two
// SQL functions that only ever name rows of the public reads. Everything shown
// is then read with the public client, as every guest loader is (C31).

export type ListingUploader = { ownerId: string; count: number };

/** The one definition of an uploader's listings: what their page lists and a
 * detail page counts. */
async function uploaderListingRefs(ownerId: string): Promise<ListingRef[]> {
  const { data, error } = await createServiceClient().rpc(
    "public_owner_listing_ids",
    { p_owner: ownerId },
  );
  if (error) throw error;
  return publicListingRefs(data);
}

/**
 * A public listing's uploader and how many public listings they have (this one
 * included), for the detail page's "ბეჟო (3)" link. Cached like the listing
 * itself. Optional: any failure is logged and the page keeps the plain name.
 */
export async function getCachedListingUploader(
  kind: "property" | "service",
  id: string,
): Promise<ListingUploader | null> {
  if (!isUuid(id)) return null;
  try {
    return await unstable_cache(
      async (): Promise<ListingUploader | null> => {
        const { data: ownerId, error } = await createServiceClient().rpc(
          "public_listing_owner",
          { p_kind: kind, p_id: id },
        );
        if (error) throw error;
        if (!ownerId) return null;
        const count = (await uploaderListingRefs(ownerId)).length;
        return count > 0 ? { ownerId, count } : null;
      },
      ["listing-uploader", kind, id],
      {
        tags: [listingTag(kind, id)],
        revalidate: PUBLIC_LISTING_REVALIDATE_S,
      },
    )();
  } catch (error) {
    console.error(
      "[listing-uploader]",
      kind,
      id,
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

const UPLOADER_PROPERTY_COLUMNS = `${PROPERTY_COLUMNS}, type` as const;
// Ids per request: each costs ~40 URL characters, and the API refuses a long URL.
const IDS_PER_READ = 100;

function chunksOf(ids: string[]): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += IDS_PER_READ)
    chunks.push(ids.slice(i, i + IDS_PER_READ));
  return chunks;
}

const idsOf = (refs: ListingRef[], kind: ListingRef["kind"]) =>
  refs.filter((ref) => ref.kind === kind).map((ref) => ref.id);

/**
 * Every public listing of one uploader, both kinds in one list (SUPER VIP, VIP,
 * newest, id), plus their public profile. Shared by the page and its metadata.
 * A read error throws (the page's error boundary, never an empty list).
 */
export const loadUploaderListings = cache(async function loadUploaderListings(
  ownerId: string,
) {
  if (!isUuid(ownerId)) return null;
  const refs = await uploaderListingRefs(ownerId);
  if (refs.length === 0) return null;

  const supabase = createPublicClient();
  const readProperties = (ids: string[]) =>
    fetchAllRows((from, to) =>
      supabase
        .from("public_properties")
        .select(UPLOADER_PROPERTY_COLUMNS)
        .in("id", ids)
        .order("id")
        .range(from, to),
    );
  const readServices = (ids: string[]) =>
    fetchAllRows((from, to) =>
      supabase
        .from("public_services")
        .select(SERVICE_COLUMNS)
        .in("id", ids)
        .order("id")
        .range(from, to),
    );

  const [properties, services, profile] = await Promise.all([
    Promise.all(chunksOf(idsOf(refs, "property")).map(readProperties)),
    Promise.all(chunksOf(idsOf(refs, "service")).map(readServices)),
    supabase
      .from("public_listing_profiles")
      .select("display_name, avatar_url, is_verified")
      .eq("id", ownerId)
      .maybeSingle(),
  ]);
  if (profile.error) throw profile.error;

  const listings = [
    ...properties.flat().map((row) => ({ kind: "property" as const, row })),
    ...services.flat().map((row) => ({ kind: "service" as const, row })),
  ].sort((a, b) => compareListings(a.row, b.row));
  if (listings.length === 0) return null;

  return { profile: profile.data, listings };
});
