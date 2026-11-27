import { createPublicClient } from "@/lib/supabase/server";
import { getCvCountsForServices } from "@/lib/data/getCachedPublicListing";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CategoryIntro from "@/components/seo/CategoryIntro";
import { buildPageMetadata } from "@/lib/seo";
import EmploymentPageClient from "./EmploymentPageClient";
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
    path: "/employment",
    title: t("employment"),
    description: t("employmentDesc"),
  });
}

export default async function EmploymentPage({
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
      // Only the columns the vacancy cards + filters use — keeps the prerendered
      // RSC payload small. Keep in sync with EmploymentListing.
      .select(
        "id, title, position, location, description, price, salary_type, salary_range, salary_daily, salary_min, salary_max, work_schedule, employment_schedule, employment_type, discount_percent, discount_expires_at, is_vip, is_super_vip, created_at, ownership_verified",
      )
      .eq("category", "employment")
      .order("is_super_vip", { ascending: false })
      .order("is_vip", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );

  const cvCounts = await getCvCountsForServices(services.map((s) => s.id));

  return (
    <>
      <Breadcrumbs
        locale={locale}
        items={[{ name: tNav("employment"), path: "/employment" }]}
      />
      <EmploymentPageClient services={services} cvCounts={cvCounts} />
      <CategoryIntro locale={locale} topic="employment" listings={services} />
    </>
  );
}
