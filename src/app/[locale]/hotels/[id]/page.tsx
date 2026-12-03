import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getMockProperty, isMockPropertyId } from "@/lib/mock/properties";
import type { PropertyWithProfile } from "@/lib/data/getPropertyById";
import {
  getCachedPublicProperty,
  getCachedPublicCalendar,
  getCachedPublicPriceOverrides,
} from "@/lib/data/getCachedPublicListing";
import { getCachedListingUploader } from "@/lib/data/uploaderListings";
import { pickDescription } from "@/lib/seo/description";
import { buildListingMetadata, redirectToCanonicalListing } from "@/lib/seo";
import { propertyViewUrl } from "@/lib/utils/listingUrls";
import ListingBreadcrumbs from "@/components/seo/ListingBreadcrumbs";
import ListingFacts, {
  listingFactsText,
  propertyFactsFromRow,
} from "@/components/seo/ListingFacts";
import RelatedListings from "@/components/seo/RelatedListings";
import { HotelJsonLd } from "@/components/seo/ListingJsonLd";
import HotelDetailClient from "./HotelDetailClient";

interface Props {
  params: Promise<{ locale: AppLocale; id: string }>;
}

// ISR (on-demand): rendered on first request per id, cached and edge-cacheable
// (s-maxage=60), revalidated every 60s and purged by revalidateTag
// ("property:<id>"). This route must NEVER touch cookies()/headers()/auth on any
// code path — a runtime static→dynamic flip is a hard 500 in Next 15 (E132),
// not a graceful bail-out. Owner/admin preview of pending listings lives under
// /preview/hotels/[id] (force-dynamic), reached via the middleware rewrite on
// ?preview=1 + auth cookie. Keep the literal in sync with
// PUBLIC_LISTING_REVALIDATE_S (segment config must be a literal).
export const revalidate = 60;

// No build-time prerender — the empty list keeps the build free of any Supabase
// dependency; each id renders on first request (dynamicParams default true).
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  // Cached public listing only — the cookie-aware metadata fallback lives on
  // the /preview route. A miss (pending/blocked/deleted) gets the not-found title.
  // A transient error rethrows, as in the page body, instead of being cached as
  // a not-found title.
  const data = isMockPropertyId(id)
    ? getMockProperty(id)
    : await getCachedPublicProperty(id).catch((err: unknown) => {
        unstable_rethrow(err);
        throw err;
      });

  if (!data) {
    return { title: t("detail.hotelNotFound") };
  }

  const title = t("detail.hotelTitle", { title: data.title });
  const description = pickDescription(
    data.description,
    await listingFactsText(locale, propertyFactsFromRow(data)),
  );

  return {
    title,
    description,
    ...buildListingMetadata({
      locale,
      title,
      description,
      images: data.photos ?? [],
      path: `/hotels/${id}`,
    }),
  };
}

export default async function HotelDetailPage({ params }: Props) {
  const { locale, id } = await params;

  // Mock ids are non-UUID, so the cached fetch below would return null for
  // them; branch explicitly to keep demo listings rendering.
  if (isMockPropertyId(id)) {
    const mock = getMockProperty(id);
    if (!mock) notFound();
    return (
      <HotelDetailClient
        property={mock}
        calendarBlocks={[]}
        priceOverrides={[]}
      />
    );
  }

  // Cached public (active) listing — zero DB round-trip on a cache hit. A
  // transient miss-time error rethrows so this render fails (uncached) instead
  // of caching a 404 of a live listing for the next 60s.
  // Start the extras alongside the listing rather than after it: they used to
  // be a second serial round-trip wave, which doubles the DB latency this page
  // waits on. The `.catch()` marks `extras` ITSELF as handled (the derived
  // promise it returns is what `void` discards), so an early notFound() unwind
  // can't surface an unhandled rejection — which under `next start` can take
  // the whole single-instance process down. `await extras` below still rejects,
  // so a real failure stays loud instead of silently rendering a page with no
  // calendar.
  const extras = Promise.all([
    getCachedPublicCalendar(id),
    getCachedPublicPriceOverrides(id),
    // Never rejects: a failure leaves the host's plain name (C68).
    getCachedListingUploader("property", id),
  ]);
  void extras.catch(() => {});

  let cached: PropertyWithProfile | null = null;
  try {
    cached = await getCachedPublicProperty(id);
  } catch (err) {
    unstable_rethrow(err);
    throw err;
  }

  if (!cached) {
    notFound();
  }

  redirectToCanonicalListing(
    `/hotels/${id}`,
    propertyViewUrl(cached),
    locale,
  );

  const [calendarBlocks, priceOverrides, uploader] = await extras;

  return (
    <>
      <ListingBreadcrumbs
        locale={locale}
        kind="hotels"
        title={cached.title}
        path={`/hotels/${id}`}
      />
      <HotelJsonLd
        locale={locale}
        path={`/hotels/${id}`}
        property={cached}
      />
      <HotelDetailClient
        property={cached}
        isPending={false}
        calendarBlocks={calendarBlocks}
        priceOverrides={priceOverrides}
        uploader={uploader}
      />
      <ListingFacts
        locale={locale}
        kind="hotels"
        facts={propertyFactsFromRow(cached)}
      />
      <RelatedListings
        locale={locale}
        kind="hotels"
        excludeId={id}
      />
    </>
  );
}
