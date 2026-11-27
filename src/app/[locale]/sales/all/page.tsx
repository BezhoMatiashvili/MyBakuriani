import { createPublicClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { pathForLocale } from "@/lib/seo/alternates";
import { routing } from "@/i18n/routing";
import { parseListingNumber } from "@/lib/listing-number";
import { findPublicListingByNumber } from "@/lib/data/findPublicListingByNumber";
import SalesGridClient from "./SalesGridClient";
import { firstPhotoOnly } from "@/lib/utils/photos";
import { fetchAllRows } from "@/lib/data/fetchAllRows";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildPageMetadata({
    locale,
    path: "/sales/all",
    title: t("salesAll"),
    description: t("salesAllDesc"),
    noindex: true,
  });
}

interface Props {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function toCsv(value: string | string[] | undefined): string[] | undefined {
  if (typeof value !== "string" || !value) return undefined;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export default async function SalesGridPage({ params, searchParams }: Props) {
  const sp = await searchParams;
  // An exact listing ID in the keyword box opens that listing (C61).
  const listingNumber = parseListingNumber(
    typeof sp.q === "string" ? sp.q : null,
  );
  if (listingNumber !== null) {
    const listingPath = await findPublicListingByNumber(listingNumber);
    if (listingPath) {
      const { locale } = await params;
      redirect(pathForLocale(listingPath, locale, routing.defaultLocale));
    }
  }
  // No cookies needed — filtering happens client-side from searchParams, so use
  // the anon client to avoid the auth overhead. (Page stays dynamic because it
  // reads searchParams.)
  const supabase = createPublicClient();

  // Only the columns SalesGridClient filters and renders (keep in sync with its
  // SaleGridListing type); the grid shows one photo per card.
  // Every listing, never a fixed number of them (C63): the grid filters and
  // pages the whole catalog.
  const properties = await fetchAllRows((from, to) =>
    supabase
      .from("public_properties")
      .select(
        "id, listing_number, created_at, title, description, location, photos, type, sale_price, sale_price_gel, sale_price_currency, price_per_night, area_sqm, cadastral_code, rooms, capacity, amenities, house_rules, organization_id, developer, roi_percent, construction_status, construction_progress_percent, renovation_status, is_vip, is_super_vip, discount_percent, discount_expires_at, ownership_verified",
      )
      .eq("is_for_sale", true)
      .order("is_super_vip", { ascending: false })
      .order("is_vip", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  ).catch((error: { message?: string }) => {
    console.error("[sales/all] failed to load properties", error.message);
    return null;
  });

  const initialType = typeof sp.type === "string" ? sp.type : undefined;
  const initialLocation =
    typeof sp.location === "string" ? sp.location : undefined;
  const initialPriceMin =
    typeof sp.price_min === "string" ? Number(sp.price_min) : undefined;
  const initialPriceMax =
    typeof sp.price_max === "string" ? Number(sp.price_max) : undefined;
  const initialAreaMin =
    typeof sp.area_min === "string" ? Number(sp.area_min) : undefined;
  const initialAreaMax =
    typeof sp.area_max === "string" ? Number(sp.area_max) : undefined;
  const initialCadastral =
    typeof sp.cadastral === "string" ? sp.cadastral : undefined;
  const initialRoiMin =
    typeof sp.roi_min === "string" ? Number(sp.roi_min) : undefined;
  const initialConstruction =
    typeof sp.construction === "string" ? sp.construction : undefined;
  const initialRenovation =
    typeof sp.renovation === "string" ? sp.renovation : undefined;
  const initialKeyword = typeof sp.q === "string" ? sp.q : undefined;

  return (
    <SalesGridClient
      properties={(properties ?? []).map(firstPhotoOnly)}
      initialType={initialType}
      initialTypes={toCsv(sp.types)}
      initialLocation={initialLocation}
      initialPriceMin={initialPriceMin}
      initialPriceMax={initialPriceMax}
      initialAreaMin={initialAreaMin}
      initialAreaMax={initialAreaMax}
      initialCadastral={initialCadastral}
      initialRooms={toCsv(sp.rooms)
        ?.map(Number)
        .filter((n) => !isNaN(n))}
      initialPayment={toCsv(sp.payment)}
      initialSellerTypes={toCsv(sp.seller)}
      initialRoiMin={initialRoiMin}
      initialConstruction={initialConstruction}
      initialRenovation={initialRenovation}
      initialKeyword={initialKeyword}
    />
  );
}
