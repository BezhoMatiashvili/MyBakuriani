import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { smsFeatureMode } from "@/lib/sms/feature-flags";
import { getMockProperty, isMockPropertyId } from "@/lib/mock/properties";
import type { PropertyWithProfile } from "@/lib/data/getPropertyById";
import { getCachedPublicProperty } from "@/lib/data/getCachedPublicListing";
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
import SaleDetailClient from "./SaleDetailClient";

interface Props {
  params: Promise<{ locale: AppLocale; id: string }>;
}

// ISR (on-demand): rendered on first request per id, cached and edge-cacheable
// (s-maxage=60), revalidated every 60s and purged by revalidateTag
// ("property:<id>"). This route must NEVER touch cookies()/headers()/auth on any
// code path — a runtime static→dynamic flip is a hard 500 in Next 15 (E132),
// not a graceful bail-out. Owner/admin preview of pending listings lives under
// /preview/sales/[id] (force-dynamic), reached via the middleware rewrite on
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
    return { title: t("detail.saleNotFound") };
  }

  const title = t("detail.saleTitle", { title: data.title });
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
      path: `/sales/${id}`,
    }),
  };
}

export default async function SaleDetailPage({ params }: Props) {
  const { locale, id } = await params;
  // Env-only read (static-safe). Owner/QA visibility is decided client-side
  // inside PriceDropAlertButton via useAuth() — no auth round-trip here.
  const priceAlertMode = smsFeatureMode("SMS_PRICE_DROP_MODE");

  // Mock ids are non-UUID, so the cached fetch below would return null for
  // them; branch explicitly to keep demo listings rendering.
  if (isMockPropertyId(id)) {
    const mock = getMockProperty(id);
    if (!mock) notFound();
    return (
      <SaleDetailClient
        property={mock}
        priceAlertMode={priceAlertMode}
      />
    );
  }

  // Cached public (active) listing — zero DB round-trip on a cache hit. A
  // transient miss-time error rethrows so this render fails (uncached) instead
  // of caching a 404 of a live listing for the next 60s.
  // The seller's listings, alongside; never rejects (a failure leaves the
  // plain name, C68).
  const uploaderPromise = getCachedListingUploader("property", id);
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
    `/sales/${id}`,
    propertyViewUrl(cached),
    locale,
  );

  const uploader = await uploaderPromise;

  return (
    <>
      <ListingBreadcrumbs
        locale={locale}
        kind="sales"
        title={cached.title}
        path={`/sales/${id}`}
      />
      <SaleDetailClient
        property={cached}
        isPending={false}
        priceAlertMode={priceAlertMode}
        uploader={uploader}
      />
      <ListingFacts
        locale={locale}
        kind="sales"
        facts={propertyFactsFromRow(cached)}
      />
      <RelatedListings
        locale={locale}
        kind="sales"
        excludeId={id}
      />
    </>
  );
}
