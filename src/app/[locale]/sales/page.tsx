import { createPublicClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CategoryIntro from "@/components/seo/CategoryIntro";
import { buildPageMetadata } from "@/lib/seo";
import SalesPageClient from "./SalesPageClient";
import { firstPhotoOnly } from "@/lib/utils/photos";
import { fetchAllRows } from "@/lib/data/fetchAllRows";

// Public listing data changes rarely; serve from the ISR cache instead of a
// per-request DB round-trip. createPublicClient reads no cookies, so the page
// is statically cacheable (the cookie-bound client forced dynamic rendering).
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildPageMetadata({
    locale,
    path: "/sales",
    title: t("salesPage"),
    description: t("salesPageDesc"),
  });
}

export default async function SalesPage({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}) {
  const { locale } = await params;
  const tNav = await getTranslations({ locale, namespace: "Footer" });
  const supabase = createPublicClient();

  // Every listing, never a fixed number of them (C63): the client filters,
  // sorts and pages the whole catalog.
  const properties = await fetchAllRows((from, to) =>
    supabase
      .from("public_properties")
      // Only the columns the sale cards + filters use — keeps the prerendered
      // RSC payload small. Keep in sync with SaleListing.
      .select(
        "id, title, location, photos, sale_price, sale_price_gel, sale_price_currency, type, area_sqm, roi_percent, construction_status, amenities, house_rules, discount_percent, discount_expires_at, is_vip, is_super_vip, created_at, ownership_verified",
      )
      .eq("is_for_sale", true)
      .order("is_super_vip", { ascending: false })
      .order("is_vip", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );

  return (
    <>
      <Breadcrumbs
        locale={locale}
        items={[{ name: tNav("forSale"), path: "/sales" }]}
      />
      <SalesPageClient properties={properties.map(firstPhotoOnly)} />
      <CategoryIntro locale={locale} topic="sales" listings={properties} />
    </>
  );
}
