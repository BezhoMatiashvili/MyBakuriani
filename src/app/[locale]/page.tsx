import { createPublicClient } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";
import HomeAbout from "@/components/seo/HomeAbout";
import JsonLd from "@/components/seo/JsonLd";
import { siteJsonLd } from "@/lib/seo/jsonld";
import { SITE_LOGO_PATH, SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { CONTACT_EMAIL, CONTACT_PHONE_E164 } from "@/lib/site-contact";
import LandingPage from "@/app/[locale]/_landing/LandingPage";
import {
  LANDING_BLOG_COLUMNS,
  LANDING_EMPLOYMENT_COLUMNS,
  LANDING_HOTEL_COLUMNS,
  LANDING_RENTAL_COLUMNS,
  LANDING_SALE_COLUMNS,
  LANDING_SERVICE_COLUMNS,
  toLandingBlogPost,
} from "@/app/[locale]/_landing/columns";
import { firstPhotoOnly } from "@/lib/utils/photos";
import { fetchSlotCreatives } from "@/lib/banner-slots-server";
import {
  getActiveZones,
  nearestZoneFrom,
  FALLBACK_ZONES,
  type Zone,
} from "@/lib/zones/server";
import { getLiveStatusCards } from "@/lib/status-cards/live";
import { emptySaleResearch } from "@/lib/sale-research";
import { getSaleResearch } from "@/lib/sale-research-server";
import { getCvCountsForServices } from "@/lib/data/getCachedPublicListing";
import { withTimeout } from "@/lib/with-timeout";
import type { BannerCreative } from "@/lib/banner-creative";
import type { Metadata } from "next";
import type { AppLocale } from "@/i18n/routing";

const LANDING_DATA_TIMEOUT_MS = 15_000;
const LANDING_DEP_TIMEOUT_MS = 7_000;

export type PricePerSqmByZone = Record<string, number | null>;

// The locale must be passed explicitly. getTranslations("Metadata") resolves the
// locale by reading headers(), and this page is ISR (`revalidate` below), so that
// read is an illegal static-to-dynamic transition and throws a 500. It happens for
// any URL whose first segment isn't a real locale — every single-segment dotted
// path lands here, because middleware skips dotted paths and so never rewrites
// them (e.g. a crawler hitting /ads.txt or an iOS device hitting
// /apple-touch-icon.png). The invalid locale is then rejected by the guard in
// `[locale]/layout.tsx`, which is what turns these into a clean 404.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildPageMetadata({
    locale,
    path: "/",
    title: t("siteTitle"),
    description: t("siteDescription"),
  });
}

export const revalidate = 120;

// Four rows per category, in the order LandingPage sorts by, so a row built
// from two categories still gets its true first four. The services row is
// handyman + cleaning, as on /services: with handyman alone it showed the one
// handyman listing and none of the cleaning ones (2026-10-13). The vacancy row
// has its own query below, with the columns /employment's card reads.
const LANDING_SERVICE_CATEGORIES = [
  "transport",
  "handyman",
  "cleaning",
  "entertainment",
  "food",
] as const;

async function fetchLandingServices(
  supabase: ReturnType<typeof createPublicClient>,
) {
  const [results, employment] = await Promise.all([
    Promise.all(
      LANDING_SERVICE_CATEGORIES.map((category) =>
        supabase
          .from("public_services")
          .select(LANDING_SERVICE_COLUMNS)
          .eq("category", category)
          .order("is_super_vip", { ascending: false })
          .order("is_vip", { ascending: false })
          .order("has_active_discount", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(4),
      ),
    ),
    // The vacancy row shows the same card as /employment, so its rows carry
    // the position, description and schedules too. Same order as above.
    supabase
      .from("public_services")
      .select(LANDING_EMPLOYMENT_COLUMNS)
      .eq("category", "employment")
      .order("is_super_vip", { ascending: false })
      .order("is_vip", { ascending: false })
      .order("has_active_discount", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(4),
  ]);
  const failed = [...results, employment].find((result) => result.error);
  return {
    data: failed
      ? null
      : [
          ...results.flatMap((result) => result.data ?? []),
          ...(employment.data ?? []),
        ],
    error: failed?.error ?? null,
  };
}

// Takes a promise so the landing queries fire in parallel with the zones
// fetch — zones are only needed for post-query aggregation below.
async function fetchLandingProps(zonesPromise: Promise<Zone[]>) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    throw new Error(
      "[landing:configuration] Supabase public URL and anon key are required",
    );
  }

  const supabase = createPublicClient();
  const nowIso = new Date().toISOString();

  const criticalQueries = withLandingTimeout(
    Promise.all([
      supabase
        .from("public_properties")
        .select(LANDING_RENTAL_COLUMNS)
        .eq("is_for_sale", false)
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("public_properties")
        .select(LANDING_HOTEL_COLUMNS)
        .eq("type", "hotel")
        .eq("is_for_sale", false)
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("public_properties")
        .select(LANDING_SALE_COLUMNS)
        .eq("is_for_sale", true)
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("public_properties")
        .select(LANDING_RENTAL_COLUMNS)
        .eq("is_for_sale", false)
        // VIP tiers plus listings with an active discount badge (2026 price
        // list: the badge places a listing in the special-offers section).
        // The timestamp is quoted — ISO strings contain PostgREST-reserved
        // characters.
        .or(
          `is_vip.eq.true,is_super_vip.eq.true,and(discount_percent.gt.0,or(discount_expires_at.is.null,discount_expires_at.gt."${nowIso}"))`,
        )
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12),
      fetchLandingServices(supabase),
    ]),
    "critical_listings",
  );

  // Blog posts and the sale-price aggregate are optional. They start beside
  // the critical reads, but each owns its timeout/error fallback so neither
  // can turn successful property and service sections into empty arrays.
  const blogQuery = withLandingTimeout(
    supabase
      .from("blog_posts")
      .select(LANDING_BLOG_COLUMNS)
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(6),
    "blog_posts",
  ).catch((error: unknown) => {
    logOptionalLandingError("blog_posts", error);
    return null;
  });

  // Main-page VIP section (2026 price list §2.3; standard VIP joined SUPER VIP
  // there on 2026-10-12): SUPER VIP first, then VIP, newest first within a
  // tier. The order is in the query so the limit never drops a SUPER VIP for
  // a VIP (NULLS LAST: a descending sort would put a NULL flag first).
  // Rentals and sales are read apart so neither view loses its rows to the
  // other. Optional like the blog: a failure hides the section instead of
  // failing the landing render. The public views already drop expired flags.
  const vipSectionProperties = (isForSale: boolean) =>
    supabase
      .from("public_properties")
      .select(LANDING_SALE_COLUMNS)
      .eq("is_for_sale", isForSale)
      .or("is_super_vip.eq.true,is_vip.eq.true")
      .order("is_super_vip", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(12);
  const superVipQuery = withLandingTimeout(
    Promise.all([
      vipSectionProperties(false),
      vipSectionProperties(true),
      supabase
        .from("public_services")
        .select(LANDING_SERVICE_COLUMNS)
        .or("is_super_vip.eq.true,is_vip.eq.true")
        .order("is_super_vip", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(8),
    ]),
    "super_vip",
  ).catch((error: unknown) => {
    logOptionalLandingError("super_vip", error);
    return null;
  });

  const aggregateQuery = withLandingTimeout(
    supabase
      .from("public_properties")
      .select("sale_price, area_sqm, location_lat, location_lng")
      .eq("is_for_sale", true)
      .not("sale_price", "is", null)
      .not("area_sqm", "is", null)
      .gt("area_sqm", 0)
      .not("location_lat", "is", null)
      .not("location_lng", "is", null)
      // Bounded: this was the one unbounded scan on the landing render path.
      // 500 sale rows is ~10x the current live count; the zone averages are
      // statistical anyway, so a cap loses nothing.
      .limit(500),
    "sale_price_aggregate",
  ).catch((error: unknown) => {
    logOptionalLandingError("sale_price_aggregate", error);
    return null;
  });

  const [criticalResults, zones] = await Promise.all([
    criticalQueries,
    zonesPromise,
  ]);
  const [hotOffersResult, hotelsResult, saleResult, vipResult, servicesResult] =
    criticalResults;

  const hotOffers = requireLandingData("hot_offers", hotOffersResult);
  const hotels = requireLandingData("hotels", hotelsResult);
  const saleProperties = requireLandingData("sale_properties", saleResult);
  const vipProperties = requireLandingData("vip_properties", vipResult);
  const services = requireLandingData("services", servicesResult);
  // Applicant counts for the vacancy row, as /employment shows them. Optional:
  // a slow or failed read gives null (the cards then show no count) and never
  // fails the render. A service-role count read, no cookies (C28).
  const cvCountsQuery = withTimeout<Record<string, number> | null>(
    getCvCountsForServices(
      services.filter((s) => s.category === "employment").map((s) => s.id),
    ),
    LANDING_DEP_TIMEOUT_MS,
    null,
  ).catch((error: unknown) => {
    logOptionalLandingError("employment_cv_counts", error);
    return null;
  });

  const [blogResult, aggregateResult, superVipResults, employmentCvCounts] =
    await Promise.all([
      blogQuery,
      aggregateQuery,
      superVipQuery,
      cvCountsQuery,
    ]);
  const blogPosts = optionalLandingData("blog_posts", blogResult);
  // One list for both views: LandingPage keeps the rentals, SaleLandingBody
  // gets the sales, each still in its query's order.
  const superVipProperties = [
    ...optionalLandingData("super_vip_rentals", superVipResults?.[0] ?? null),
    ...optionalLandingData("super_vip_sales", superVipResults?.[1] ?? null),
  ];
  const superVipServices = optionalLandingData(
    "super_vip_services",
    superVipResults?.[2] ?? null,
  );
  const saleAggregateRows = optionalLandingData(
    "sale_price_aggregate",
    aggregateResult,
  );

  // Cards and map pins render photos[0] only (see firstPhotoOnly).
  return {
    hotOffers: hotOffers.map(firstPhotoOnly),
    hotels: hotels.map(firstPhotoOnly),
    saleProperties: saleProperties.map(firstPhotoOnly),
    vipProperties: vipProperties.map(firstPhotoOnly),
    services: services.map(firstPhotoOnly),
    employmentCvCounts,
    blogPosts,
    superVipProperties: superVipProperties.map((row) => firstPhotoOnly(row)),
    superVipServices: superVipServices.map((row) => firstPhotoOnly(row)),
    pricePerSqmByZone: aggregateResult
      ? aggregatePricePerSqm(zones, saleAggregateRows)
      : emptyAggregate(zones),
  };
}

async function withLandingTimeout<T>(
  promise: PromiseLike<T>,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(
            `[landing:${label}] timed out after ${LANDING_DATA_TIMEOUT_MS}ms`,
          ),
        ),
      LANDING_DATA_TIMEOUT_MS,
    );
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeout]);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith(`[landing:${label}]`)
    ) {
      throw error;
    }
    throw new Error(`[landing:${label}] query execution failed`, {
      cause: error,
    });
  } finally {
    clearTimeout(timer);
  }
}

type LandingQueryResult<T> = {
  data: T | null;
  error: { code?: string; message?: string } | null;
};

function landingQueryError(label: string, result: LandingQueryResult<unknown>) {
  if (result.error) {
    const code = result.error.code ? ` (${result.error.code})` : "";
    return new Error(
      `[landing:${label}] Supabase query failed${code}: ${result.error.message ?? "unknown error"}`,
    );
  }
  return new Error(
    `[landing:${label}] Supabase query returned no data without an error`,
  );
}

function requireLandingData<T>(
  label: string,
  result: LandingQueryResult<T>,
): T {
  if (result.error || result.data === null) {
    throw landingQueryError(label, result);
  }
  return result.data;
}

function optionalLandingData<T>(
  label: string,
  result: LandingQueryResult<T> | null,
): T | [] {
  if (!result) return [];
  if (result.error || result.data === null) {
    logOptionalLandingError(label, landingQueryError(label, result));
    return [];
  }
  return result.data;
}

function logOptionalLandingError(label: string, error: unknown) {
  console.error(`[landing:${label}] optional query unavailable`, error);
}

function emptyAggregate(zones: Zone[]): PricePerSqmByZone {
  return zones.reduce((acc, zone) => {
    acc[zone.name_ka] = zone.price_per_sqm_override ?? null;
    return acc;
  }, {} as PricePerSqmByZone);
}

function aggregatePricePerSqm(
  zones: Zone[],
  rows: Array<{
    sale_price: number | null;
    area_sqm: number | null;
    location_lat: number | null;
    location_lng: number | null;
  }>,
): PricePerSqmByZone {
  const sums: Record<string, number> = {};
  const counts: Record<string, number> = {};
  for (const zone of zones) {
    sums[zone.name_ka] = 0;
    counts[zone.name_ka] = 0;
  }

  for (const row of rows) {
    if (
      row.sale_price == null ||
      row.area_sqm == null ||
      row.area_sqm <= 0 ||
      row.location_lat == null ||
      row.location_lng == null
    ) {
      continue;
    }
    const zone = nearestZoneFrom(zones, row.location_lat, row.location_lng);
    if (!zone) continue;
    sums[zone.name_ka] += row.sale_price / row.area_sqm;
    counts[zone.name_ka] += 1;
  }

  return zones.reduce((acc, zone) => {
    // A manual override always wins over the computed listing average.
    acc[zone.name_ka] =
      zone.price_per_sqm_override ??
      (counts[zone.name_ka] > 0
        ? sums[zone.name_ka] / counts[zone.name_ka]
        : null);
    return acc;
  }, {} as PricePerSqmByZone);
}

async function LandingWithData({ locale }: { locale: AppLocale }) {
  // Non-listing dependencies remain time-bounded and degradable. Critical
  // property/service failures escape fetchLandingProps so ISR preserves the
  // last successful page instead of caching a blank refresh.
  const zonesPromise = withTimeout(
    getActiveZones(),
    LANDING_DEP_TIMEOUT_MS,
    FALLBACK_ZONES,
  );
  const [zones, props, bannerCreatives, statusCards, saleResearch] =
    await Promise.all([
      zonesPromise,
      fetchLandingProps(zonesPromise),
      // One fetch covers every home placement. The landing page renders these
      // server-side (no flash, no layout shift above the fold); every other
      // surface gets them client-side from /api/banner-slots.
      withTimeout<BannerCreative[] | null>(
        fetchSlotCreatives(),
        LANDING_DEP_TIMEOUT_MS,
        null,
      ).then((creatives) => {
        if (creatives) return creatives;
        // The slots refill from /api/banner-slots in the browser (C47).
        logOptionalLandingError(
          "banner_slots",
          new Error(`timed out after ${LANDING_DEP_TIMEOUT_MS} ms`),
        );
        return [] as BannerCreative[];
      }),
      // The admin cards with live weather / road / lift status laid over them,
      // the same cards every other page shows (src/lib/status-cards/live.ts).
      getLiveStatusCards(LANDING_DEP_TIMEOUT_MS),
      // The admin's edits of the sale-mode research section; the defaults
      // show when there are none or the read is slow.
      withTimeout(
        getSaleResearch(),
        LANDING_DEP_TIMEOUT_MS,
        emptySaleResearch(),
      ),
    ]);

  return (
    <LandingPage
      zones={zones}
      statusCards={statusCards}
      saleResearch={saleResearch}
      hotOffers={props.hotOffers}
      hotels={props.hotels}
      saleProperties={props.saleProperties}
      vipProperties={props.vipProperties}
      superVipProperties={props.superVipProperties}
      superVipServices={props.superVipServices}
      services={props.services}
      employmentCvCounts={props.employmentCvCounts}
      // The visitor's language when the post is translated (C60); bodies
      // and the other languages stay on the server.
      blogPosts={props.blogPosts.map((post) => toLandingBlogPost(post, locale))}
      bannerCreatives={bannerCreatives}
      pricePerSqmByZone={props.pricePerSqmByZone}
    />
  );
}

// No <Suspense> around the landing (C40): a boundary streams the whole page as
// a `<div hidden>` segment that an inline script swaps in, which crawlers that
// do not run JavaScript never see as visible content. The page is ISR
// (`revalidate` above), so the data is awaited at revalidation time, not per
// visitor.
export default async function Home({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}) {
  const { locale } = await params;
  return (
    <>
      <JsonLd
        data={siteJsonLd({
          siteUrl: SITE_URL,
          name: SITE_NAME,
          logoUrl: `${SITE_URL}${SITE_LOGO_PATH}`,
          telephone: CONTACT_PHONE_E164,
          email: CONTACT_EMAIL,
        })}
      />
      <LandingWithData locale={locale} />
      <HomeAbout locale={locale} />
    </>
  );
}
