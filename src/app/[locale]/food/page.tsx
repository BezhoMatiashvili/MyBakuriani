import { createPublicClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CategoryIntro from "@/components/seo/CategoryIntro";
import { buildPageMetadata } from "@/lib/seo";
import FoodPageClient from "./FoodPageClient";
import { firstPhotoOnly } from "@/lib/utils/photos";
import { fetchAllRows } from "@/lib/data/fetchAllRows";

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
    path: "/food",
    title: t("food"),
    description: t("foodDesc"),
  });
}

export default async function FoodPage({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}) {
  const { locale } = await params;
  const tNav = await getTranslations({ locale, namespace: "Navbar" });
  const supabase = createPublicClient();

  // Every listing, never a fixed number of them (C63): the client filters,
  // sorts and pages the whole catalog.
  const services = await fetchAllRows((from, to) =>
    supabase
      .from("public_services")
      // Only the columns the food cards + filters use — keeps the prerendered
      // RSC payload small. Keep in sync with PublicService in FoodPageClient.
      .select(
        "id, title, category, location, photos, price, price_unit, cuisine_type, schedule, operating_hours, is_vip, is_super_vip, created_at, best_active_menu_item_discount_percent, ownership_verified, restaurant_type, description",
      )
      .eq("category", "food")
      .order("is_super_vip", { ascending: false })
      .order("is_vip", { ascending: false })
      .order("has_active_discount", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );

  return (
    <>
      <Breadcrumbs
        locale={locale}
        items={[{ name: tNav("food"), path: "/food" }]}
      />
      <FoodPageClient services={services.map(firstPhotoOnly)} />
      <CategoryIntro locale={locale} topic="food" listings={services} />
    </>
  );
}
