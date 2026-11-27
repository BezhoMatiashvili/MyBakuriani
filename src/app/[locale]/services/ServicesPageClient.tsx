"use client";
import { useState, useMemo } from "react";
import { Search, Wrench, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Tables } from "@/lib/types/database";
import ServiceCard from "@/components/cards/ServiceCard";
import ScrollReveal from "@/components/shared/ScrollReveal";
import BannerSlot from "@/components/banners/BannerSlot";
import { interleaveSponsored } from "@/lib/ad-rotation";
import { ResponsiveFilterSheet } from "@/components/shared/ResponsiveFilterSheet";
import { keywordFilter } from "@/lib/search/keyword";

// The subset of public_services columns this page actually renders (cards +
// filters). The server query selects exactly these; widening usage here will
// surface as a type error until the select in page.tsx is updated to match.
type PublicService = Pick<
  Tables<"public_services">,
  | "id"
  | "title"
  | "category"
  | "position"
  | "location"
  | "photos"
  | "price"
  | "price_unit"
  | "discount_percent"
  | "discount_expires_at"
  | "schedule"
  | "operating_hours"
  | "is_vip"
  | "is_super_vip"
  | "has_whatsapp"
  | "created_at"
  | "ownership_verified"
  | "description"
  | "service_field"
>;

const CATEGORIES = [
  "all",
  "cleaning",
  "plumbing",
  "electric",
  "locks",
  "repair",
  "other",
] as const;

// The words that put a listing under a chip. The form saves no position, so the
// title is read; the description only when the title names no trade (a
// locksmith's "repair" must not file it under appliance repair).
const TRADE_WORDS: Record<string, string[]> = {
  cleaning: ["დამლაგებ", "დასუფთავ", "დალაგებ"],
  plumbing: ["სანტექნიკ", "ქვაბ"],
  electric: ["ელექტრიკ", "ელექტროობ"],
  locks: ["საკეტ", "ჩაკეტილ", "გასაღებ"],
  repair: ["შეკეთებ", "შემკეთებ", "რემონტ"],
};

const ITEMS_PER_PAGE = 9;

interface Props {
  services: PublicService[];
}

function tradesOf(s: PublicService): string[] {
  const named = (text: string) => {
    const lower = text.toLowerCase();
    return Object.keys(TRADE_WORDS).filter((trade) =>
      TRADE_WORDS[trade].some((word) => lower.includes(word)),
    );
  };
  const inTitle = named(`${s.title} ${s.position ?? ""}`);
  const trades = inTitle.length ? inTitle : named(s.description ?? "");
  return s.category === "cleaning" ? [...trades, "cleaning"] : trades;
}

function matchesCategory(s: PublicService, value: string): boolean {
  const trades = tradesOf(s);
  return value === "other" ? trades.length === 0 : trades.includes(value);
}

export default function ServicesPageClient({ services }: Props) {
  const t = useTranslations("ServicesPage");
  const tShared = useTranslations("Shared");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    const matches = keywordFilter(searchQuery);
    return services.filter((s) => {
      if (activeCategory !== "all" && !matchesCategory(s, activeCategory))
        return false;
      return matches({
        kind: "service",
        type: s.category,
        title: [s.title, s.position].join(" "),
        location: s.location,
        body: [s.description, s.service_field].join(" "),
      });
    });
  }, [services, activeCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      {/* Hero */}
      <section
        className="relative px-4 pb-16 pt-12 text-center lg:pb-20 lg:pt-16"
        style={{
          background: "linear-gradient(135deg, #0E2150 0%, #1E3A7B 100%)",
        }}
      >
        <div className="mx-auto max-w-3xl">
          {/* No entrance fade: the h1 is the LCP element (C40). */}
          <div>
            <h1 className="text-[30px] font-black leading-[38px] lg:text-[48px] lg:leading-[56px]">
              <span className="text-[#60A5FA]">{t("heroTitle1")}</span>{" "}
              <span className="text-white">{t("heroTitle2")}</span>{" "}
              <span className="text-white">{t("heroLocation")}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[24px] text-white/70">
              {t("heroSubtitle")}
            </p>
          </div>
          <div className="mx-auto mt-8 flex max-w-[720px] items-center gap-2 rounded-full bg-white p-2 shadow-lg">
            <div className="flex flex-1 items-center gap-2 pl-4">
              <Search className="h-5 w-5 text-[#94A3B8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={t("searchPlaceholder")}
                className="h-10 w-full border-0 bg-transparent text-sm text-[#1E293B] outline-none placeholder:text-[#94A3B8]"
              />
            </div>
            <button
              type="button"
              className="h-11 shrink-0 rounded-full bg-[#2563EB] px-6 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8] lg:h-10"
            >
              {t("search")}
            </button>
          </div>
        </div>
      </section>

      {/* Filters card */}
      <ResponsiveFilterSheet
        title={t("categoryLabel")}
        selectedLabels={
          activeCategory === "all" ? [] : [t(`categories.${activeCategory}`)]
        }
      >
        <div className="relative z-10 mx-auto -mt-16 max-w-7xl rounded-[28px] bg-white p-6 shadow-[0px_10px_40px_-8px_rgba(15,23,42,0.15)] sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="shrink-0 pt-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#94A3B8] sm:w-[180px]">
              {t("categoryLabel")}
            </span>
            <div className="scrollbar-hide flex flex-1 flex-nowrap gap-2 overflow-x-auto lg:flex-wrap lg:overflow-visible">
              {CATEGORIES.map((value) => (
                <button
                  key={value}
                  onClick={() => {
                    setActiveCategory(value);
                    setCurrentPage(1);
                  }}
                  className={`min-h-11 shrink-0 rounded-full px-5 py-2 text-sm font-medium transition-colors lg:min-h-0 ${
                    activeCategory === value
                      ? "bg-[#2563EB] text-white shadow-[0px_4px_10px_-2px_rgba(37,99,235,0.35)]"
                      : "bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                  }`}
                >
                  {t(`categories.${value}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </ResponsiveFilterSheet>

      {/* Results */}
      <section className="mx-auto w-full max-w-7xl flex-1 px-4 py-12">
        <h2 className="mb-6 text-[28px] font-black leading-[34px] text-[#1E293B]">
          {t("results", { count: filtered.length })}
        </h2>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F8FAFC]">
              <Wrench className="h-8 w-8 text-[#64748B]" />
            </div>
            <h3 className="text-[17px] font-black text-[#1E293B]">
              {t("noResults")}
            </h3>
            <p className="mt-1 text-sm text-[#64748B]">
              {tShared("tryChangeFilters")}
            </p>
          </div>
        ) : (
          <>
            <div
              data-testid="services-results-grid"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-6"
            >
              <BannerSlot
                placement="listing_top"
                bare
                className="col-span-full"
              />
              {interleaveSponsored(
                paginated.map((s, i) => (
                  <ScrollReveal key={s.id} delay={i * 0.05}>
                    <ServiceCard
                      id={s.id}
                      createdAt={s.created_at}
                      title={s.title}
                      category={s.category}
                      location={s.location}
                      photos={s.photos ?? []}
                      price={s.price}
                      priceUnit={s.price_unit}
                      discountPercent={s.discount_percent ?? 0}
                      discountExpiresAt={s.discount_expires_at}
                      isVip={s.is_vip ?? false}
                      isSuperVip={s.is_super_vip ?? false}
                      isOwnershipVerified={s.ownership_verified ?? false}
                      variant="avatar"
                      schedule={s.schedule}
                      operatingHours={s.operating_hours}
                      phone={null}
                      hasWhatsapp={s.has_whatsapp ?? false}
                      providerName={s.position}
                      // `availabilityStatus` used to be derived from
                      // `discount_percent > 0`, which is an unrelated column: the
                      // avatar variant turns "busy" into `phone={null}` on the
                      // WhatsApp button, so buying a discount removed the only way
                      // to contact the provider. Nothing tracks real availability
                      // for services yet, so leave it unset (= active).
                      availabilityStatus="active"
                    />
                  </ScrollReveal>
                )),
                (slot) => (
                  <BannerSlot
                    key={`sponsored-${slot}`}
                    placement="listing_grid"
                    bare
                    position={slot}
                  />
                ),
              )}
            </div>
            {totalPages > 1 && (
              <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex size-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50 lg:size-10"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {pageNumbers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCurrentPage(p)}
                    className={`flex size-11 items-center justify-center rounded-full text-sm font-bold transition-colors lg:size-10 ${
                      currentPage === p
                        ? "bg-[#2563EB] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex size-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50 lg:size-10"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
