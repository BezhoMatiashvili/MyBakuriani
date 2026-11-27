import { createPublicClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CategoryIntro from "@/components/seo/CategoryIntro";
import { buildPageMetadata } from "@/lib/seo";
import TransportPageClient from "./TransportPageClient";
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
    path: "/transport",
    title: t("transport"),
    description: t("transportDesc"),
  });
}

export default async function TransportPage({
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
      // Only the columns the transport cards + filters use — keeps the
      // prerendered RSC payload small. Keep in sync with TransportService.
      .select(
        "id, title, category, location, photos, price, price_unit, discount_percent, discount_expires_at, is_vip, is_super_vip, has_whatsapp, profile_is_verified, transport_type, vehicle_capacity, vehicle_make, vehicle_color, features, route, routes, created_at, ownership_verified, description",
      )
      .eq("category", "transport")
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
        items={[{ name: tNav("transport"), path: "/transport" }]}
      />
      <TransportPageClient services={services.map(firstPhotoOnly)} />
      <CategoryIntro locale={locale} topic="transport" listings={services} />
    </>
  );
}
