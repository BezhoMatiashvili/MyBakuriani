"use client";

import { useCallback, useMemo, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { ArrowRight, Flame, Plus } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";

import { RentBuyToggle } from "@/components/search/RentBuyToggle";
import {
  SaleSearchBox,
  type SaleSearchFilters,
} from "@/components/search/SaleSearchBox";
import SalePropertyCard from "@/components/cards/SalePropertyCard";
import { readPaymentOptions } from "@/lib/constants/sale-listing";
import ScrollReveal from "@/components/shared/ScrollReveal";
import BannerSlotView from "@/components/banners/BannerSlotView";
import type { BannerCreative } from "@/lib/banner-creative";
import { SkierLoader } from "@/components/shared/SkierLoader";
import type { MapProperty } from "@/components/maps/BakurianiMap";
import { cn } from "@/lib/utils";
import { formatSalePrice } from "@/lib/utils/format";
import { useMoney } from "@/lib/currency/client";
import { HERO_NOISE_BACKGROUND } from "@/lib/utils/heroTexture";
import { isDiscountActive } from "@/lib/utils/pricing";
import type { LandingSaleProperty } from "./columns";
import { useHomeListingMode } from "@/components/layout/HomeListingModeContext";
import { FALLBACK_ZONES, listingMapPoint, type Zone } from "@/lib/zones/types";
import { useAllListingPins } from "@/lib/maps/useAllListingPins";
import { ZoneIcon } from "@/lib/zones/icon";
import { MobileRail } from "@/components/shared/MobileRail";
import { SALE_ZONE_PRICES_HIDDEN } from "@/lib/features";
import {
  resolveSaleResearch,
  type SaleResearchContent,
} from "@/lib/sale-research";

const BakurianiMap = dynamic(
  () =>
    import("@/components/maps/BakurianiMap").then((mod) =>
      mod.canvasReady.then(() => mod),
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC]">
        <SkierLoader variant="inline" />
      </div>
    ),
  },
);

interface SaleLandingBodyProps {
  mode: "rent" | "sale";
  onModeChange: (mode: "rent" | "sale") => void;
  saleProperties?: LandingSaleProperty[];
  superVipProperties?: LandingSaleProperty[];
  pricePerSqmByZone?: Record<string, number | null>;
  // The admin's edits of the research section (src/lib/sale-research.ts).
  saleResearch?: SaleResearchContent;
  zones: Zone[];
  bannerCreatives?: BannerCreative[];
}

// Seeded zone slugs have display translations under Zones.<slug>; unknown
// (admin-created) zones fall back to their Georgian name_ka.
const TRANSLATED_ZONE_SLUGS = new Set<string>(
  FALLBACK_ZONES.map((z) => z.slug),
);

function renderZoneIcon(icon: string, zoneSlug: string, isLast: boolean) {
  return (
    <ZoneIcon
      icon={icon}
      zoneSlug={zoneSlug}
      className={`size-[18px] ${isLast ? "text-[#94A3B8]" : "text-[#16A34A]"}`}
    />
  );
}

const ZONE_CARD_ROW_CLASS =
  "scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0";

/** SalePropertyCard props from a public_properties sale row. */
function toSaleCard(p: LandingSaleProperty) {
  return {
    id: p.id,
    title: p.title,
    location: p.location,
    photos: Array.isArray(p.photos) ? (p.photos as string[]) : [],
    // The card prints these in its seller's currency, or the other stored
    // number after a pick (C54).
    sale: p,
    type: p.type,
    area: p.area_sqm ?? null,
    rooms: p.rooms,
    // Only a stored ROI, the same number the ROI filter reads.
    roi: p.roi_percent ? Number(p.roi_percent) : undefined,
    constructionStatus: p.construction_status ?? null,
    constructionProgressPercent: p.construction_progress_percent ?? null,
    discountPercent: p.discount_percent ?? 0,
    discountExpiresAt: p.discount_expires_at ?? null,
    // public_properties already masks an expired VIP as false.
    isVip: p.is_vip ?? false,
    isSuperVip: p.is_super_vip ?? false,
    createdAt: p.created_at,
    paymentOptions: readPaymentOptions(p.house_rules),
    isOwnershipVerified: p.ownership_verified ?? false,
  };
}

// ─── Component ──────────────────────────────────────────────────────────

export default function SaleLandingBody({
  mode,
  onModeChange,
  saleProperties,
  superVipProperties,
  pricePerSqmByZone,
  saleResearch,
  zones,
  bannerCreatives = [],
}: SaleLandingBodyProps) {
  const t = useTranslations("Landing");
  const money = useMoney();
  const locale = useLocale();
  const tZones = useTranslations("Zones");
  const router = useRouter();
  const { setListingMode } = useHomeListingMode();

  // A zone's average stays dollars (sale_price, C54); a pick converts it like
  // the SaleSearchBox appraisal beside it (C55).
  const formatPricePerSqm = (avg: number | null | undefined): string => {
    if (avg == null || !Number.isFinite(avg)) return "—";
    return t("sale.pricePerSqm", {
      price: money.format(avg, "USD", formatSalePrice(avg)),
    });
  };

  // Research section: the admin's text or figure where set, else the catalog
  // text / built-in figure (src/lib/sale-research.ts).
  const research = resolveSaleResearch(saleResearch, locale, (key) =>
    t(`sale.${key}`),
  );

  useEffect(() => {
    setListingMode(mode);
  }, [mode, setListingMode]);

  const [showMap, setShowMap] = useState(false);
  const [discountOnly, setDiscountOnly] = useState(false);

  const handleSearch = useCallback(
    (sf: SaleSearchFilters) => {
      const params = new URLSearchParams();
      if (sf.location) params.set("location", sf.location);
      if (sf.propertyType) params.set("type", sf.propertyType);
      if (sf.propertyTypes.length)
        params.set("types", sf.propertyTypes.join(","));
      if (sf.priceMin) params.set("price_min", String(sf.priceMin));
      if (sf.priceMax) params.set("price_max", String(sf.priceMax));
      if (sf.cadastralCode) params.set("cadastral", sf.cadastralCode);
      if (sf.rooms.length) params.set("rooms", sf.rooms.join(","));
      if (sf.areaMin > 0) params.set("area_min", String(sf.areaMin));
      if (sf.areaMax > 0 && sf.areaMax < 500)
        params.set("area_max", String(sf.areaMax));
      if (sf.payment.length) params.set("payment", sf.payment.join(","));
      if (sf.sellerTypes.length) params.set("seller", sf.sellerTypes.join(","));
      if (sf.roiMin != null) params.set("roi_min", String(sf.roiMin));
      if (sf.constructionStatus)
        params.set("construction", sf.constructionStatus);
      if (sf.renovationStatus) params.set("renovation", sf.renovationStatus);
      if (sf.keyword.trim()) params.set("q", sf.keyword.trim());
      router.push(`/sales/all?${params.toString()}`);
    },
    [router],
  );

  // Build card data — prefer DB, fall back to mocks.
  const saleCards = useMemo(
    () => (saleProperties ?? []).map(toSaleCard),
    [saleProperties],
  );
  // Main-page VIP section (2026 price list §2.3) — sale listings, SUPER VIP
  // first, then VIP (the server's order).
  const superVipCards = useMemo(
    () => (superVipProperties ?? []).map(toSaleCard),
    [superVipProperties],
  );

  const gridCards = useMemo(
    () =>
      (discountOnly
        ? saleCards.filter((card) =>
            isDiscountActive(card.discountPercent, card.discountExpiresAt),
          )
        : saleCards
      ).slice(0, 3),
    [discountOnly, saleCards],
  );

  // The home's own sale rows' pins: all the map has until it asks for every
  // sale (below), or if that read fails.
  const teaserPins = useMemo<MapProperty[]>(
    () =>
      (saleProperties ?? []).flatMap((p) => {
        const point = listingMapPoint(zones, p);
        if (!point) return [];
        return [
          {
            id: p.id,
            title: p.title,
            // The price columns only: a pin shows no discount.
            sale: {
              sale_price: p.sale_price,
              sale_price_gel: p.sale_price_gel,
              sale_price_currency: p.sale_price_currency,
            },
            lat: point.lat,
            lng: point.lng,
            approximate: point.approximate || undefined,
            isVip: p.is_vip ?? false,
            isSuperVip: p.is_super_vip ?? false,
            photo: Array.isArray(p.photos)
              ? (p.photos[0] as string)
              : undefined,
          },
        ];
      }),
    [saleProperties, zones],
  );
  // The map shows every sale (C67), read when it is first opened.
  const mapProperties = useAllListingPins("sale", zones, teaserPins, showMap);

  const heroZones = zones.slice(0, 4);
  const extraZones = zones.slice(4);
  const lastZoneId = zones[zones.length - 1]?.id;

  const renderZoneCard = (zone: Zone, className?: string) => {
    const isLast = zone.id === lastZoneId;
    return (
      <StatCard
        key={zone.id}
        className={className}
        label={
          TRANSLATED_ZONE_SLUGS.has(zone.slug)
            ? tZones(`${zone.slug}.name`)
            : zone.name_ka
        }
        // pricePerSqmByZone is keyed by the DB name_ka — keep as-is.
        value={formatPricePerSqm(pricePerSqmByZone?.[zone.name_ka])}
        icon={renderZoneIcon(zone.icon, zone.slug, isLast)}
        highlight={isLast}
      />
    );
  };

  return (
    <div className="flex flex-col">
      {/* ═══ 1. Hero (green) ═══ */}
      <section
        data-testid="homepage-hero"
        className={cn(
          "relative flex items-start justify-center px-4 pt-10 lg:pt-16",
          // Without the hanging zone cards the hero closes below the search
          // box, as it does with the map open.
          showMap || SALE_ZONE_PRICES_HIDDEN
            ? "pb-14 lg:pb-16"
            : "pb-0 sm:pb-14 lg:pb-0",
        )}
        style={{
          background:
            "linear-gradient(180deg, #0B3A2C 0%, #0F4C3A 55%, #134E3A 100%)",
        }}
      >
        {/* subtle texture (inline noise; see heroTexture.ts) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: HERO_NOISE_BACKGROUND,
            mixBlendMode: "overlay",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1180px] text-center">
          {/* No entrance fade on the h1: it is the LCP element (C40). */}
          <div>
            <h1 className="text-[28px] font-black leading-[1.08] tracking-[-0.7px] text-white sm:text-[36px] lg:text-[64px] lg:leading-[68px] lg:tracking-[-1.25px]">
              {t("sale.heroTitleTop")}
              <br />
              <span className="text-[#6EE7B7]">
                {t("sale.heroTitleHighlight")}
              </span>
            </h1>
          </div>

          <div className="mt-8 flex justify-center">
            <RentBuyToggle value={mode} onChange={onModeChange} />
          </div>

          <div className="relative z-20 mt-6">
            <SaleSearchBox
              onSearch={handleSearch}
              showInvestmentFilters={true}
              showMap={showMap}
              onShowMapChange={setShowMap}
              zones={zones}
            />
          </div>

          {/* Phones: every zone in one scroll row that hangs 72px below the
              hero, like the rent status cards (pb-3 keeps the shadow from
              being clipped by the scroller). sm+: the first 4 overhang 42px
              and extras render after this section. Hidden for now
              (SALE_ZONE_PRICES_HIDDEN), with their spacers. */}
          {!SALE_ZONE_PRICES_HIDDEN && (
            <div
              className={cn(
                ZONE_CARD_ROW_CLASS,
                "mt-5 pb-3 sm:mt-8 sm:pb-0",
                !showMap && "-mb-[84px] sm:-mb-[42px]",
              )}
            >
              {heroZones.map((zone) => renderZoneCard(zone))}
              {extraZones.map((zone) => renderZoneCard(zone, "sm:hidden"))}
            </div>
          )}
        </div>
      </section>

      {/* Phones: reserve the 72px card overhang (+ gutter). */}
      {!SALE_ZONE_PRICES_HIDDEN && !showMap && (
        <div aria-hidden className="h-[calc(72px+1.5rem)] sm:hidden" />
      )}

      {/* No extras row to absorb the hanging first row: reserve its 42px
          overhang (+ gutter) so banners below never sit underneath it. */}
      {!SALE_ZONE_PRICES_HIDDEN && extraZones.length === 0 && !showMap && (
        <div aria-hidden className="hidden sm:block sm:h-[calc(42px+1.5rem)]" />
      )}

      {!SALE_ZONE_PRICES_HIDDEN && extraZones.length > 0 && (
        <div
          data-testid="homepage-sale-extra-zone-cards"
          className="hidden px-4 sm:block"
        >
          <div
            className={cn(
              "mx-auto w-full max-w-[1180px]",
              // 42px hanging first row + 16px gutter, so extras sit below it
              // and push ads / listings down instead of overlapping them.
              showMap ? "pb-2 pt-4" : "pb-6 pt-4 sm:pt-[calc(42px+1rem)]",
            )}
          >
            <div className={ZONE_CARD_ROW_CLASS}>
              {extraZones.map((zone) => renderZoneCard(zone))}
            </div>
          </div>
        </div>
      )}

      {/* ═══ Inline map (toggled by the map button in SaleSearchBox) ═══ */}
      {showMap && (
        <div className="mx-auto w-full max-w-[1180px] px-4 pt-6">
          <div className="overflow-hidden rounded-[24px] border border-[#E2E8F0] shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)]">
            <BakurianiMap
              className="h-[420px] w-full"
              embedded
              expandable
              properties={mapProperties}
              onPropertyClick={(id) => router.push(`/sales/${id}`)}
              zones={zones}
            />
          </div>
        </div>
      )}

      <BannerSlotView
        placement="home_top_strip"
        creatives={bannerCreatives}
        className={SALE_ZONE_PRICES_HIDDEN ? "mt-6" : undefined}
      />

      <BannerSlotView placement="home_hero" creatives={bannerCreatives} />

      {/* ═══ VIP — main-page section (2026 price list §2.3) ═══ */}
      {superVipCards.length > 0 && (
        <section className="px-4 py-12 lg:py-16">
          <div className="mx-auto max-w-[1180px]">
            <ScrollReveal>
              <div className="mb-8">
                <h2
                  data-testid="homepage-super-vip-heading"
                  className="text-[17px] font-black leading-[22px] text-[#1E293B] lg:text-[26px] lg:leading-[32px]"
                >
                  {t("superVipTitle")}
                </h2>
                <p className="mt-1 text-[12px] font-medium leading-[17px] text-[#64748B] lg:text-[13px] lg:leading-[20px]">
                  {t("superVipSubtitle")}
                </p>
              </div>
            </ScrollReveal>
            <MobileRail
              desktopClassName="lg:mx-0 lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0 lg:snap-none"
              desktopItemClassName="lg:h-full lg:w-auto lg:snap-none"
            >
              {superVipCards.map((card) => (
                <ScrollReveal key={card.id} className="h-full">
                  <SalePropertyCard {...card} />
                </ScrollReveal>
              ))}
            </MobileRail>
          </div>
        </section>
      )}

      {/* ═══ Sales grid ═══ */}
      <section className="bg-[#F8FAFC] px-4 py-12 lg:py-16">
        <div className="mx-auto max-w-[1180px]">
          <ScrollReveal>
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[17px] font-black leading-[22px] text-[#1E293B] lg:text-[26px] lg:leading-[32px]">
                  {t("sale.forSaleTitle")}
                </h2>
                <p className="mt-1 text-[12px] font-medium leading-[17px] text-[#64748B] lg:text-[13px] lg:leading-[20px]">
                  {t("sale.forSaleSubtitle")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDiscountOnly((value) => !value)}
                  aria-pressed={discountOnly}
                  aria-label={t("discountsOnly")}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors sm:gap-3 sm:px-4 sm:py-2 lg:min-h-0",
                    discountOnly
                      ? "border border-[#F97316]/30 bg-[#FFF7ED] text-[#F97316]"
                      : "border border-[#E2E8F0] bg-white text-[#64748B]",
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <Flame className="hidden h-3.5 w-3.5 sm:block" />
                    <span className="hidden sm:inline">
                      {t("discountsOnly")}
                    </span>
                    <span className="text-[14px] font-black sm:hidden">%</span>
                  </span>
                  <span
                    className={cn(
                      "relative inline-flex h-[20px] w-[40px] items-center rounded-full transition-colors",
                      discountOnly ? "bg-[#F97316]" : "bg-[#CBD5E1]",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute size-[16px] rounded-full bg-white shadow-sm transition-all",
                        discountOnly ? "right-0.5" : "left-0.5",
                      )}
                    />
                  </span>
                </button>
                <Link
                  href="/create/sale"
                  className="hidden items-center gap-1.5 rounded-full bg-[#16A34A] px-4 py-2 text-[13px] font-bold text-white shadow-[0px_4px_10px_-2px_rgba(22,163,74,0.35)] transition-colors hover:bg-[#15803D] lg:inline-flex"
                >
                  <Plus className="size-4" />
                  {t("sale.add")}
                </Link>
                <Link
                  href="/sales"
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#16A34A] bg-white px-4 py-2 text-[13px] font-bold text-[#16A34A] hover:bg-[#F0FDF4] lg:min-h-0"
                >
                  {t("sale.viewAll")} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </ScrollReveal>

          <MobileRail
            desktopClassName="lg:mx-0 lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0 lg:snap-none"
            desktopItemClassName="lg:h-full lg:w-auto lg:snap-none"
          >
            {gridCards.map((card) => (
              <ScrollReveal key={card.id} className="h-full">
                <SalePropertyCard {...card} />
              </ScrollReveal>
            ))}
          </MobileRail>
        </div>
      </section>

      {/* ═══ 4. Q3 2024 research section ═══ */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-[1180px] rounded-[24px] border border-[#E7EEE9] bg-white p-8 shadow-[0px_4px_20px_-2px_rgba(15,61,46,0.06)] md:p-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <ScrollReveal>
                <span className="mb-3 block text-[11px] font-black uppercase tracking-[1.2px] text-[#16A34A]">
                  {research.eyebrow}
                </span>
                <h2 className="text-[26px] font-black leading-[32px] text-[#1E293B] md:text-[30px] md:leading-[36px]">
                  {research.title}
                </h2>
                <p className="mt-3 text-[14px] font-medium leading-[22px] text-[#64748B]">
                  {research.body}
                </p>
              </ScrollReveal>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <ResearchStat
                  value={research.roiValue}
                  label={research.roiLabel}
                />
                <ResearchStat
                  value={research.entryValue}
                  label={research.entryLabel}
                />
              </div>
            </div>

            <ScrollReveal delay={0.1}>
              <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-end lg:gap-10">
                <div className="flex flex-col items-center gap-4">
                  <span className="text-[12px] font-bold text-[#64748B]">
                    {research.chartTitle}
                  </span>
                  <DonutChart
                    segments={[
                      {
                        value: research.smallShare,
                        color: "#16A34A",
                        label: t("sale.smallApartments"),
                      },
                      {
                        value: 100 - research.smallShare,
                        color: "#D1FAE5",
                        label: t("sale.other"),
                      },
                    ]}
                  />
                </div>
                <ul className="flex flex-col gap-3">
                  <li className="flex items-center gap-2 text-[13px] font-bold text-[#1E293B]">
                    <span className="size-3 rounded-sm bg-[#16A34A]" />
                    {research.smallLegend}
                  </li>
                  <li className="flex items-center gap-2 text-[13px] font-bold text-[#64748B]">
                    <span className="size-3 rounded-sm bg-[#D1FAE5]" />
                    {research.otherLegend}
                  </li>
                </ul>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  );
}

// ─── Hero stat card ─────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sublabel,
  icon,
  highlight,
  className,
}: {
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <div
      data-zone-card
      className={cn(
        "flex w-max min-w-[140px] max-w-[260px] shrink-0 snap-start flex-col justify-between rounded-[16px] px-5 py-4 text-left shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1)] sm:w-auto sm:min-w-auto sm:max-w-none",
        highlight
          ? "border border-white/10 bg-[#0A1F2E] text-white"
          : "border border-[#E7EEE9] bg-white text-[#1E293B]",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        {icon && (
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-full",
              highlight ? "bg-white/10" : "bg-[#F0FDF4]",
            )}
          >
            {icon}
          </span>
        )}
        <span
          className={cn(
            "text-[11px] font-bold uppercase tracking-[0.55px]",
            highlight ? "text-[#CBD5E1]" : "text-[#64748B]",
          )}
        >
          {label}
        </span>
      </div>
      <div className="mt-2">
        <span
          className={cn(
            "block text-[22px] font-black leading-[28px]",
            highlight ? "text-white" : "text-[#0F172A]",
          )}
        >
          {value}
        </span>
        {sublabel && (
          <span
            className={cn(
              "mt-0.5 block text-[11px] font-medium",
              highlight ? "text-[#94A3B8]" : "text-[#94A3B8]",
            )}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Research stat box ─────────────────────────────────────────────────

function ResearchStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[16px] border border-[#DBEAFE] bg-[#EFF6FF] p-5">
      <span className="block text-[22px] font-black leading-[28px] text-[#2563EB]">
        {value}
      </span>
      <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.55px] text-[#64748B]">
        {label}
      </span>
    </div>
  );
}

// ─── Donut chart (SVG) ─────────────────────────────────────────────────

function DonutChart({
  segments,
}: {
  segments: { value: number; color: string; label: string }[];
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;
  return (
    <svg
      viewBox="0 0 160 160"
      className="size-[170px] -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="80"
        cy="80"
        r={radius}
        fill="none"
        stroke="#F1F5F9"
        strokeWidth="20"
      />
      {segments.map((segment, i) => {
        const dash = (segment.value / total) * circumference;
        const gap = circumference - dash;
        const offset = -((accumulated / total) * circumference);
        accumulated += segment.value;
        return (
          <circle
            key={i}
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="20"
            strokeLinecap="butt"
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={offset}
          />
        );
      })}
    </svg>
  );
}
