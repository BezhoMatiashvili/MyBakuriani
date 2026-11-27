import { createPublicClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CategoryIntro from "@/components/seo/CategoryIntro";
import { buildPageMetadata } from "@/lib/seo";
import EntertainmentPageClient from "./EntertainmentPageClient";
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
    path: "/entertainment",
    title: t("entertainment"),
    description: t("entertainmentDesc"),
  });
}

export default async function EntertainmentPage({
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
      // Only the columns the cards + filters use — keeps the prerendered RSC
      // payload small. Keep in sync with PublicService in EntertainmentPageClient.
      .select(
        "id, title, category, activity_category, location, photos, price, price_unit, discount_percent, discount_expires_at, is_vip, is_super_vip, has_whatsapp, created_at, ownership_verified, description, activity_type",
      )
      .eq("category", "entertainment")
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
        items={[{ name: tNav("entertainment"), path: "/entertainment" }]}
      />
      <EntertainmentPageClient services={services.map(firstPhotoOnly)} />
      <CategoryIntro
        locale={locale}
        topic="entertainment"
        listings={services}
      />
    </>
  );
}
