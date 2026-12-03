import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import EmploymentCard from "@/components/cards/EmploymentCard";
import PropertyCard from "@/components/cards/PropertyCard";
import ServiceCard from "@/components/cards/ServiceCard";
import { areaNamer } from "@/components/seo/areaName";
import {
  employmentScheduleLabel,
  toEmploymentCard,
  toPropertyCard,
  toServiceCard,
} from "@/components/seo/RelatedListings";
import type { AppLocale } from "@/i18n/routing";
import { loadUploaderListings } from "@/lib/data/uploaderListings";
import { buildPageMetadata } from "@/lib/seo";
import {
  propertyCardKind,
  serviceCardKind,
  uploaderPath,
} from "@/lib/uploader-listings";
import { isUuid } from "@/lib/utils/uuid";

interface Props {
  params: Promise<{ locale: AppLocale; userId: string }>;
}

// Every public listing of one uploader, reached from their name on a listing
// detail page (C68). ISR like the detail pages (C28): never cookies(),
// headers() or searchParams; each owner renders on first request and is kept
// 60 s (next.config.ts gives it the same bounded edge cache).
export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, userId } = await params;
  const t = await getTranslations({ locale, namespace: "UploaderListings" });
  const data = await loadUploaderListings(userId);
  if (!data) return { title: t("notFound") };
  const name = data.profile?.display_name || t("nameFallback");
  // A person's page: kept out of search results and the sitemap.
  return buildPageMetadata({
    locale,
    path: uploaderPath(userId),
    title: t("metaTitle", { name }),
    description: t("metaDescription", { name, count: data.listings.length }),
    noindex: true,
  });
}

export default async function UploaderListingsPage({ params }: Props) {
  const { locale, userId } = await params;
  if (!isUuid(userId)) notFound();
  const data = await loadUploaderListings(userId);
  if (!data) notFound();

  const t = await getTranslations({ locale, namespace: "UploaderListings" });
  const tOpts = await getTranslations({ locale, namespace: "ListingOptions" });
  const areaOf = await areaNamer(locale);
  const name = data.profile?.display_name || t("nameFallback");
  const avatar = data.profile?.avatar_url ?? null;

  const cards = data.listings.map((item) => {
    if (item.kind === "property") {
      return (
        <PropertyCard
          key={item.row.id}
          {...toPropertyCard(item.row, propertyCardKind(item.row), areaOf)}
        />
      );
    }
    const kind = serviceCardKind(item.row);
    return kind === "employment" ? (
      <EmploymentCard
        key={item.row.id}
        {...toEmploymentCard(
          item.row,
          employmentScheduleLabel(item.row, tOpts),
          areaOf,
        )}
      />
    ) : (
      <ServiceCard key={item.row.id} {...toServiceCard(item.row, kind, areaOf)} />
    );
  });

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 lg:pt-12">
      <header className="mb-8 flex items-center gap-4">
        <div className="relative size-16 shrink-0">
          <div className="relative size-full overflow-hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC]">
            {avatar ? (
              <Image
                src={avatar}
                alt={name}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <span className="flex size-full items-center justify-center text-[22px] font-bold text-[#94A3B8]">
                {name.charAt(0)}
              </span>
            )}
          </div>
          {data.profile?.is_verified && (
            <BadgeCheck className="absolute -bottom-0.5 -right-0.5 size-5 text-[#10B981]" />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="break-words text-[22px] font-black leading-[28px] text-[#1E293B] lg:text-[28px] lg:leading-[34px]">
            {name}
          </h1>
          <p className="mt-1 text-[14px] font-medium text-[#64748B]">
            {t("count", { count: data.listings.length })}
          </p>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards}
      </div>
    </section>
  );
}
