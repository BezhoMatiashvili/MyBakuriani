import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { pathForLocale } from "@/lib/seo/alternates";
import { routing } from "@/i18n/routing";
import { parseListingNumber } from "@/lib/listing-number";
import { findPublicListingByNumber } from "@/lib/data/findPublicListingByNumber";
import { sanitizeQuery } from "@/lib/utils/sanitizeQuery";
import { getLiveStatusCards } from "@/lib/status-cards/live";
import { DETAIL_AUX_TIMEOUT_MS } from "@/lib/with-timeout";
import SearchPageClient from "./SearchPageClient";
import { firstPhotoOnly } from "@/lib/utils/photos";
import { fetchAllRows } from "@/lib/data/fetchAllRows";
import { sortByPromotion } from "@/lib/utils/pricing";
import { blogSnippet } from "@/lib/blog/content";
import { localizeBlogPost } from "@/lib/blog/translations";
import {
  blankCountsAsOne,
  isStayDay,
  stayNights,
} from "@/lib/search/rentSearchQuery";
import { rankByKeyword, type KeywordDoc } from "@/lib/search/keyword";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildPageMetadata({
    locale,
    path: "/search",
    title: t("search"),
    description: t("searchDesc"),
    noindex: true,
  });
}

interface SearchPageProps {
  params: Promise<{ locale: AppLocale }>;
  // A key written twice in the URL arrives as an array.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const PROPERTY_TYPES = [
  "flat",
  "apartment",
  "cottage",
  "hotel",
  "studio",
  "villa",
  "house",
  "land",
] as const;
type PropertyType = (typeof PROPERTY_TYPES)[number];

function parseNumeric(value?: string): number | "" {
  if (!value) return "";
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : "";
}

// Rooms, bathrooms and guests are whole-number columns: anything else in the URL
// is ignored rather than sent to the database, which would refuse the search.
function parseCount(value?: string): number | "" {
  const parsed = parseNumeric(value);
  return parsed !== "" &&
    Number.isInteger(parsed) &&
    parsed >= 0 &&
    parsed <= 1000
    ? parsed
    : "";
}

function parseStringList(value?: string): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePropertyTypes(value?: string): PropertyType[] {
  return parseStringList(value).filter((item): item is PropertyType =>
    (PROPERTY_TYPES as readonly string[]).includes(item),
  );
}

function parseBoolean(value?: string): boolean {
  return value === "true" || value === "1";
}

// The whole result list is computed here from the URL (C66): the client renders
// it and only rewrites the URL. A failed read throws to error.tsx, so a broken
// search never looks like "nothing found".
export default async function SearchPage({
  params: routeParams,
  searchParams,
}: SearchPageProps) {
  // One value per key: the first, when a hand-edited URL repeats it, without
  // the NUL byte the database refuses.
  const params: Record<string, string | undefined> = Object.fromEntries(
    Object.entries(await searchParams).map(([name, value]) => [
      name,
      (Array.isArray(value) ? value[0] : value)?.replaceAll("\0", ""),
    ]),
  );
  const { locale } = await routeParams;
  // An exact listing ID in the keyword box opens that listing (C61).
  const listingNumber = parseListingNumber(params.q);
  if (listingNumber !== null) {
    const listingPath = await findPublicListingByNumber(listingNumber);
    if (listingPath) {
      redirect(pathForLocale(listingPath, locale, routing.defaultLocale));
    }
  }
  // Anon client — search reads only active listings and filters by searchParams
  // (already dynamic), so there's no need for the cookie-bound client's auth cost.
  const supabase = createPublicClient();

  const keyword = (params.q ?? "").trim().slice(0, 200);
  const mode = params.mode === "sale" ? "sale" : "rent";
  const isSale = mode === "sale";
  const priceMin = parseNumeric(params.price_min);
  const priceMax = parseNumeric(params.price_max);
  const rooms = parseCount(params.rooms);
  const bathrooms = parseCount(params.bathrooms);
  const guests = parseCount(params.guests);
  const checkIn = isStayDay(params.check_in) ? params.check_in : "";
  const checkOut = isStayDay(params.check_out) ? params.check_out : "";
  const areaMin = parseNumeric(params.area_min);
  const areaMax = parseNumeric(params.area_max);
  const types = parsePropertyTypes(params.types);
  const amenities = parseStringList(params.amenities);
  const verifiedOnly = parseBoolean(params.verified_only);
  const priceColumn = isSale ? "sale_price" : "price_per_night";
  // Sale listings state no guests, nights or amenities, so those filters would
  // only empty the list. They stay in the URL for the switch back to rent.
  const nights = isSale
    ? null
    : stayNights(params.check_in, params.check_out);
  const safeLocation = params.location ? sanitizeQuery(params.location) : "";
  const locationFilter = safeLocation
    ? `location.ilike.%${safeLocation}%,title.ilike.%${safeLocation}%`
    : null;

  // A fresh query for every batch of results (C63).
  const buildQuery = () => {
    // The columns SearchPageClient renders and the keyword matcher reads.
    let query = supabase
      .from("public_properties")
      .select(
        "id, created_at, title, description, location, cadastral_code, photos, price_per_night, sale_price, sale_price_gel, sale_price_currency, capacity, rooms, bathrooms, area_sqm, type, amenities, is_vip, is_super_vip, discount_percent, discount_expires_at, is_for_sale, house_rules, ownership_verified, developer",
      );

    // A keyword searches rentals and sales alike; the switch only scopes the
    // plain list.
    if (!keyword) query = query.eq("is_for_sale", isSale);
    if (locationFilter) query = query.or(locationFilter);
    if (priceMin !== "") query = query.gte(priceColumn, priceMin);
    if (priceMax !== "") query = query.lte(priceColumn, priceMax);
    const atLeast = [
      ["rooms", rooms],
      ["bathrooms", bathrooms],
      ["capacity", isSale ? "" : guests],
    ] as const;
    for (const [column, wanted] of atLeast) {
      if (wanted === "") continue;
      const orBlank = blankCountsAsOne(column, wanted);
      query = orBlank ? query.or(orBlank) : query.gte(column, wanted);
    }
    if (areaMin !== "") query = query.gte("area_sqm", areaMin);
    if (areaMax !== "") query = query.lte("area_sqm", areaMax);
    if (types.length === 1) query = query.eq("type", types[0]);
    if (types.length > 1) query = query.in("type", types);
    // amenities is jsonb, so the filter takes JSON text. An array here is sent
    // as a Postgres array ({wifi}), which the database rejects (C66).
    if (!isSale && amenities.length > 0) {
      query = query.contains("amenities", JSON.stringify(amenities));
    }
    if (verifiedOnly) query = query.eq("ownership_verified", true);
    return query;
  };

  const readProperties = async () => {
    const rows = await fetchAllRows((from, to) =>
      buildQuery()
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );
    if (!nights || rows.length === 0) return rows;
    // Drop what is booked or blocked on any of the nights. Filtered here, not
    // with an id list in the URL: a long list is refused by the API.
    const blocked = await fetchAllRows((from, to) =>
      supabase
        .from("calendar_blocks")
        .select("property_id")
        .gte("date", nights.from)
        .lt("date", nights.to)
        .in("status", ["booked", "blocked"])
        .order("id")
        .range(from, to),
    );
    const taken = new Set(blocked.map((block) => block.property_id));
    return rows.filter((property) => !taken.has(property.id));
  };

  // Services and blog posts show only in keyword results.
  const readServices = () =>
    fetchAllRows((from, to) => {
      let query = supabase
        .from("public_services")
        .select(
          "id, created_at, title, category, location, photos, price, price_unit, discount_percent, discount_expires_at, best_active_menu_item_discount_percent, is_vip, is_super_vip, schedule, operating_hours, has_whatsapp, driver_name, vehicle_capacity, vehicle_make, transport_type, vehicle_color, features, route, routes, description, ownership_verified, position, cuisine_type, activity_type, activity_category, service_field",
        );
      if (locationFilter) query = query.or(locationFilter);
      return query
        .order("is_super_vip", { ascending: false })
        .order("is_vip", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to);
    });
  const readPosts = () =>
    fetchAllRows((from, to) =>
      supabase
        .from("blog_posts")
        .select(
          "id, slug, title, excerpt, content, title_en, excerpt_en, content_en, title_ru, excerpt_ru, content_ru, image_url",
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );

  // This page renders per request, so the live-card reads get the short
  // secondary-read budget: a slow provider falls back to the admin card instead
  // of holding the results.
  const [statusCards, properties, services, posts] = await Promise.all([
    getLiveStatusCards(DETAIL_AUX_TIMEOUT_MS),
    readProperties(),
    keyword ? readServices() : [],
    keyword ? readPosts() : [],
  ]);

  type Hit =
    | { kind: "property"; row: (typeof properties)[number] }
    | { kind: "service"; row: (typeof services)[number] }
    | { kind: "post"; row: (typeof posts)[number] };

  const toDoc = (hit: Hit): KeywordDoc => {
    if (hit.kind === "property") {
      const p = hit.row;
      return {
        kind: "property",
        title: p.title,
        location: p.location,
        body: [p.description, p.developer, p.cadastral_code].join(" "),
        type: p.type,
        forSale: p.is_for_sale,
        capacity: p.capacity,
        amenities: Array.isArray(p.amenities) ? p.amenities.map(String) : [],
      };
    }
    if (hit.kind === "service") {
      const s = hit.row;
      return {
        kind: "service",
        title: [s.title, s.position].join(" "),
        location: s.location,
        body: [
          s.description,
          s.cuisine_type,
          s.route,
          JSON.stringify(s.routes ?? ""),
          s.vehicle_make,
          s.driver_name,
          s.activity_type,
          s.activity_category,
          s.service_field,
        ].join(" "),
        type: s.category,
      };
    }
    // A post is found by any of its languages; it is shown in the visitor's.
    const b = hit.row;
    return {
      kind: "post",
      title: [b.title, b.title_en, b.title_ru].join(" "),
      body: [
        b.excerpt,
        b.excerpt_en,
        b.excerpt_ru,
        b.content,
        b.content_en,
        b.content_ru,
      ]
        .map((text) => blogSnippet(text ?? ""))
        .join(" "),
    };
  };

  const ranked = keyword
    ? rankByKeyword<Hit>(
        keyword,
        [
          ...properties.map((row) => ({ kind: "property" as const, row })),
          ...services.map((row) => ({ kind: "service" as const, row })),
          ...posts.map((row) => ({ kind: "post" as const, row })),
        ],
        toDoc,
      )
    : null;

  // Paid tiers keep their promised priority inside the ranked results.
  const shownProperties = ranked
    ? sortByPromotion(
        ranked.items.flatMap((h) => (h.kind === "property" ? [h.row] : [])),
      )
    : properties;
  const shownServices = sortByPromotion(
    ranked?.items.flatMap((h) => (h.kind === "service" ? [h.row] : [])) ?? [],
  );
  const shownPosts = (
    ranked?.items.flatMap((h) => (h.kind === "post" ? [h.row] : [])) ?? []
  ).map((post) => {
    const texts = localizeBlogPost(post, locale);
    return {
      id: post.id,
      slug: post.slug,
      image_url: post.image_url,
      title: texts.title,
      excerpt: blogSnippet(texts.excerpt || texts.content).slice(0, 200),
    };
  });

  return (
    <SearchPageClient
      properties={shownProperties.map(firstPhotoOnly)}
      services={shownServices}
      blog={shownPosts}
      partial={ranked?.partial ?? false}
      statusCards={statusCards}
      initialLocation={params.location ?? ""}
      initialCheckIn={checkIn}
      initialCheckOut={checkOut}
      initialGuests={guests}
      initialKeyword={keyword}
      initialMode={mode}
      initialFilters={{
        priceMin,
        priceMax,
        rooms: rooms === "" ? null : rooms,
        bathrooms: bathrooms === "" ? null : bathrooms,
        areaMin,
        areaMax,
        types,
        amenities,
        verifiedOnly,
      }}
    />
  );
}
