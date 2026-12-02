"use client";

import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useTransition,
} from "react";
import { useRouter } from "@/i18n/navigation";
import {
  Building,
  Plus,
  ChevronLeft,
  ChevronRight,
  Video,
  Flame,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { Tables } from "@/lib/types/database";
import PropertyCard from "@/components/cards/PropertyCard";
import ScrollReveal from "@/components/shared/ScrollReveal";
import { SkierLoader } from "@/components/shared/SkierLoader";
import {
  SearchBox,
  type SearchFilters,
  type ActiveDropdown,
} from "@/components/search/SearchBox";
import { buildRentSearchParams } from "@/lib/search/rentSearchQuery";
import { RentBuyToggle } from "@/components/search/RentBuyToggle";
import { cn } from "@/lib/utils";
import { HERO_NOISE_BACKGROUND } from "@/lib/utils/heroTexture";
import { useActiveZones } from "@/lib/zones/client";
import { listingMapPoint } from "@/lib/zones/types";
import type { MapProperty } from "@/components/maps/BakurianiMap";
import StatusCards from "@/components/landing/StatusCards";
import type { StatusCard } from "@/lib/status-cards/types";
import { isDiscountActive } from "@/lib/utils/pricing";
import BannerSlot from "@/components/banners/BannerSlot";
import { interleaveSponsored } from "@/lib/ad-rotation";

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

const ITEMS_PER_PAGE = 9;

// Subset of property columns this page renders (cards + map). The server query
// selects exactly these; using a wider field here surfaces as a type error
// until the select in page.tsx is updated to match.
export type HotelListing = Pick<
  Tables<"public_properties">,
  | "id"
  | "title"
  | "location"
  | "photos"
  | "price_per_night"
  | "sale_price"
  | "is_for_sale"
  | "location_lat"
  | "location_lng"
  | "is_vip"
  | "is_super_vip"
  | "discount_percent"
  | "discount_expires_at"
  | "created_at"
  | "capacity"
  | "rooms"
  | "amenities"
  | "hotel_stars"
  | "room_type"
  | "is_b2b_partner"
  | "ownership_verified"
>;

interface Props {
  properties: HotelListing[];
  statusCards: StatusCard[];
}

// Owns the search dropdown state (and the zone list only it renders), so
// opening a dropdown re-renders the hero alone, not the listing grid.
function HotelsHero({
  mode,
  onModeChange,
  onSearch,
  isPending,
  mapProperties,
  statusCards,
}: {
  mode: "rent" | "sale";
  onModeChange: (next: "rent" | "sale") => void;
  onSearch: (sf: SearchFilters) => void;
  isPending: boolean;
  mapProperties: MapProperty[];
  statusCards: StatusCard[];
}) {
  const tLanding = useTranslations("Landing");
  const tStatus = useTranslations("StatusCards");
  const router = useRouter();
  const [activeDropdown, setActiveDropdown] = useState<ActiveDropdown>(null);
  const dropdownPortalRef = useRef<HTMLDivElement>(null);
  const filtersPortalRef = useRef<HTMLDivElement>(null);
  const filtersBoundaryRef = useRef<HTMLDivElement>(null);
  const { zones } = useActiveZones();

  return (
    <section
      data-testid="listing-hero"
      className={cn(
        "relative flex items-start justify-center px-4 pb-14 pt-10 lg:overflow-visible lg:pb-0 lg:pt-16",
        activeDropdown ? "overflow-visible" : "overflow-hidden",
      )}
      style={{
        background:
          "linear-gradient(90deg, #101A33 -4.88%, #0E2150 51.09%, #1E419A 119.49%)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: HERO_NOISE_BACKGROUND,
          mixBlendMode: "overlay",
        }}
      />
      <div className="relative z-10 mx-auto w-full max-w-[1160px] text-center">
        {/* No entrance fade on the h1: it is the LCP element (C40). */}
        <div>
          <h1 className="text-2xl font-black leading-[1.15] tracking-[-0.7px] text-white sm:text-[32px] lg:text-[50px] lg:leading-[50px] lg:tracking-[-1.25px]">
            {tLanding("hotelsH1Lead")}{" "}
            <span className="text-[#38BDF8]">{tLanding("h1InBakuriani")}</span>
          </h1>
        </div>

        <div className="mt-6 flex justify-center">
          <RentBuyToggle value={mode} onChange={onModeChange} />
        </div>

        <div className="relative mt-6" data-testid="search-overlay-container">
          <SearchBox
            onSearch={onSearch}
            isPending={isPending}
            className="shadow-[var(--shadow-search)]"
            dropdownPortalRef={dropdownPortalRef}
            filtersPortalRef={filtersPortalRef}
            filtersBoundaryRef={filtersBoundaryRef}
            onActiveDropdownChange={setActiveDropdown}
            zones={zones}
          />

          {/* Permanently mounted (visibility toggled via CSS) so the portal
              target exists the instant the panel opens — see ApartmentsPageClient
              for why the conditional-mount version flashed a mapless fallback. */}
          <div
            ref={filtersBoundaryRef}
            onMouseDown={(e) => e.stopPropagation()}
            className={cn(
              "absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)]",
              activeDropdown === "filters"
                ? "hidden animate-in fade-in-0 slide-in-from-top-2 duration-200 lg:flex"
                : "hidden",
            )}
          >
            <div ref={filtersPortalRef} className="min-w-0 flex-1" />
            {activeDropdown === "filters" && (
              <BakurianiMap
                className="min-h-[400px] w-[280px] shrink-0 self-stretch"
                embedded
                expandable
                properties={mapProperties}
                onPropertyClick={(id) => router.push(`/hotels/${id}`)}
              />
            )}
          </div>
          {activeDropdown === "calendar" ? (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 hidden grid-cols-[1fr_auto] gap-4 lg:grid">
              <div ref={dropdownPortalRef} className="min-w-0" />
              <div className="flex w-[240px] flex-col gap-3">
                <div className="flex items-center rounded-[16px] border border-white/5 bg-[#222A3B] px-5 py-5 shadow-[var(--shadow-dark-card)]">
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.55px] text-[#94A3B8]">
                      <span className="size-2 rounded-full bg-[#EF4444]" />
                      {tStatus("cameras")}
                    </span>
                    <span className="flex items-center gap-2 text-[18px] font-black leading-[28px] text-white">
                      {tStatus("camerasValue")}
                      <Video className="size-[18px] text-[#CBD5E1]" />
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="flex h-[52px] items-center justify-center rounded-[16px] border-2 border-[#E8612D] bg-[#FFF7ED] text-[14px] font-bold text-[#E8612D] transition-colors hover:bg-[#FFEDD5]"
                >
                  {tLanding("getCoupon")}
                </button>
                <div className="flex items-center justify-between rounded-[16px] border border-[#FFEDD5] bg-[#FFF7ED] px-4 py-3">
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#F97316]">
                    <Flame className="hidden h-3.5 w-3.5 sm:block" />
                    <span className="hidden sm:inline">
                      {tLanding("discountsOnly")}
                    </span>
                    <span className="text-[14px] font-black sm:hidden">%</span>
                  </span>
                  <div className="relative inline-flex h-[20px] w-[40px] cursor-pointer items-center rounded-full bg-[#F97316]">
                    <span className="absolute right-0.5 size-[16px] rounded-full bg-white shadow-sm" />
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <StatusCards cards={statusCards} className="mt-8 sm:-mb-[42px]" />
      </div>
    </section>
  );
}

export default function HotelsPageClient({ properties, statusCards }: Props) {
  const t = useTranslations("HotelsPage");
  const tLanding = useTranslations("Landing");
  const tShared = useTranslations("Shared");
  const [mode, setMode] = useState<"rent" | "sale">("rent");
  const [currentPage, setCurrentPage] = useState(1);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // This page lists hotels only; sales have their own page.
  const handleModeChange = useCallback(
    (next: "rent" | "sale") => {
      if (next === "sale") {
        startTransition(() => router.push("/sales"));
        return;
      }
      setMode(next);
    },
    [router],
  );

  const handleSearch = useCallback(
    (sf: SearchFilters) => {
      const params = buildRentSearchParams(sf, mode);
      // A search from here looks for hotels unless another type was picked. A
      // keyword searches the whole site.
      if (!sf.keyword && !params.has("types")) params.set("types", "hotel");
      startTransition(() => {
        router.push(`/search?${params.toString()}`);
      });
    },
    [mode, router],
  );

  const listingsRef = useRef<HTMLElement>(null);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    listingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Every listing is on the map (C67): its own pin, or the centre of its zone.
  const { zones: mapZones } = useActiveZones();
  const mapProperties = useMemo<MapProperty[]>(
    () =>
      properties.flatMap((p) => {
        const point = listingMapPoint(mapZones, p);
        if (!point) return [];
        return [
          {
            id: p.id,
            title: p.title,
            price: Number(p.price_per_night),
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
    [properties, mapZones],
  );

  const filteredProperties = useMemo(
    () =>
      onlyAvailable
        ? properties.filter((p) =>
            isDiscountActive(p.discount_percent, p.discount_expires_at),
          )
        : properties,
    [properties, onlyAvailable],
  );
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProperties.length / ITEMS_PER_PAGE),
  );
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProperties, currentPage]);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const getPageNumbers = () => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <HotelsHero
        mode={mode}
        onModeChange={handleModeChange}
        onSearch={handleSearch}
        isPending={isPending}
        mapProperties={mapProperties}
        statusCards={statusCards}
      />

      {/* From lg the status cards hang 42px below the hero (sm:-mb-[42px]);
          reserve that so the listings start a full section gap below them. */}
      {statusCards.length > 0 && (
        <div aria-hidden="true" className="hidden lg:block lg:h-[42px]" />
      )}

      <section
        data-testid="listing-results"
        ref={listingsRef}
        className="mx-auto w-full max-w-[1160px] px-4 py-12 lg:py-16"
      >
        <ScrollReveal>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[26px] font-black leading-[32px] text-[#1E293B]">
                {tLanding("hotels")}
              </h2>
              <p className="mt-1 text-[13px] font-medium leading-[20px] text-[#64748B]">
                {tLanding("hotelsSubtitle")}
                {filteredProperties.length > 0 && (
                  <span className="ml-1 text-[#94A3B8]">
                    ·{" "}
                    {tShared("listingsCount", {
                      count: filteredProperties.length,
                    })}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOnlyAvailable(!onlyAvailable)}
                aria-pressed={onlyAvailable}
                aria-label={tLanding("discountsOnly")}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors sm:px-4 sm:py-2",
                  onlyAvailable
                    ? "border border-[#F97316]/30 bg-[#FFF7ED] text-[#F97316]"
                    : "border border-[#E2E8F0] bg-white text-[#64748B]",
                )}
              >
                <span className="hidden sm:inline">
                  {tLanding("discountsOnly")}
                </span>
                <span className="text-[14px] font-black sm:hidden">%</span>
                <div
                  className={cn(
                    "relative inline-flex h-[20px] w-[40px] items-center rounded-full transition-colors",
                    onlyAvailable ? "bg-[#F97316]" : "bg-[#CBD5E1]",
                  )}
                >
                  <span
                    className={cn(
                      "absolute size-[16px] rounded-full bg-white shadow-sm transition-all",
                      onlyAvailable ? "right-0.5" : "left-0.5",
                    )}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => router.push("/create")}
                className="flex items-center gap-1.5 rounded-full border border-[#2563EB] px-4 py-2 text-[12px] font-bold text-[#2563EB] transition-colors hover:bg-[#EFF6FF]"
              >
                <Plus className="size-3.5" />
                {tLanding("add")}
              </button>
            </div>
          </div>
        </ScrollReveal>

        {paginatedProperties.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F8FAFC]">
              <Building className="h-8 w-8 text-[#94A3B8]" />
            </div>
            <h3 className="text-[17px] font-black leading-[21px] text-[#1E293B]">
              {t("notFound")}
            </h3>
            <p className="mt-1 text-[13px] leading-[20px] text-[#64748B]">
              {tShared("tryChangeFilters")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            <BannerSlot
              placement="listing_top"
              bare
              className="col-span-full"
            />
            {interleaveSponsored(
              paginatedProperties.map((p, i) => (
                <ScrollReveal key={p.id} delay={i * 0.05}>
                  <PropertyCard
                    id={p.id}
                    createdAt={p.created_at}
                    title={p.title}
                    location={p.location}
                    photos={p.photos ?? []}
                    pricePerNight={
                      p.price_per_night ? Number(p.price_per_night) : null
                    }
                    sale={null}
                    capacity={p.capacity}
                    rooms={p.rooms}
                    isVip={p.is_vip ?? false}
                    isSuperVip={p.is_super_vip ?? false}
                    isOwnershipVerified={p.ownership_verified ?? false}
                    discountPercent={p.discount_percent ?? 0}
                    discountExpiresAt={p.discount_expires_at}
                    isForSale={p.is_for_sale ?? false}
                    isHotel
                    hotelStars={p.hotel_stars ?? undefined}
                    roomType={p.room_type ?? undefined}
                    isB2BPartner={p.is_b2b_partner ?? false}
                    amenityTags={
                      Array.isArray(p.amenities)
                        ? (p.amenities as string[])
                        : []
                    }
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
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => goToPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronLeft className="size-5" />
            </button>
            {getPageNumbers().map((page, idx) =>
              page === "..." ? (
                <span
                  key={`dots-${idx}`}
                  className="flex h-[44px] w-[44px] items-center justify-center text-[14px] text-[#94A3B8]"
                >
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => goToPage(page)}
                  className={cn(
                    "flex h-[44px] w-[44px] items-center justify-center rounded-full text-[14px] font-bold transition-colors",
                    currentPage === page
                      ? "bg-[#2563EB] text-white shadow-md"
                      : "border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC]",
                  )}
                >
                  {page}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
