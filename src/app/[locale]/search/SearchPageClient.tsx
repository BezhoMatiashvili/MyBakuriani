"use client";

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useTransition,
} from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Tables } from "@/lib/types/database";
import PropertyCard from "@/components/cards/PropertyCard";
import { readPaymentOptions } from "@/lib/constants/sale-listing";
import ServiceCard from "@/components/cards/ServiceCard";
import {
  FilterPanel,
  DEFAULT_FILTERS,
  type Filters,
} from "@/components/search/FilterPanel";
import {
  SearchBox,
  type ActiveDropdown,
  type SearchFilters,
} from "@/components/search/SearchBox";
import { useActiveZones } from "@/lib/zones/client";
import { RentBuyToggle } from "@/components/search/RentBuyToggle";
import StatusCards from "@/components/landing/StatusCards";
import type { StatusCard } from "@/lib/status-cards/types";
import BottomSheet from "@/components/shared/BottomSheet";
import ScrollReveal from "@/components/shared/ScrollReveal";
import { SkierLoader } from "@/components/shared/SkierLoader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HERO_NOISE_BACKGROUND } from "@/lib/utils/heroTexture";
import { FALLBACK_ZONES } from "@/lib/zones/types";
import BannerSlot from "@/components/banners/BannerSlot";
import { interleaveSponsored } from "@/lib/ad-rotation";
import { blogSnippet } from "@/lib/blog/content";
import {
  RENT_PRICE_MAX,
  RENT_PRICE_MIN,
  buildRentSearchParams,
  normalizeRentFilters,
  parseRentSearchParams,
  type RentAdvancedFilters,
} from "@/lib/search/rentSearchQuery";

// What search/page.tsx passes for each kind of result.
type SearchListing = Pick<
  Tables<"public_properties">,
  | "id"
  | "created_at"
  | "title"
  | "location"
  | "photos"
  | "price_per_night"
  | "sale_price"
  | "sale_price_gel"
  | "sale_price_currency"
  | "capacity"
  | "rooms"
  | "type"
  | "is_vip"
  | "is_super_vip"
  | "discount_percent"
  | "discount_expires_at"
  | "is_for_sale"
  | "house_rules"
  | "ownership_verified"
>;
type SearchService = Pick<
  Tables<"public_services">,
  | "id"
  | "created_at"
  | "title"
  | "category"
  | "location"
  | "photos"
  | "price"
  | "price_unit"
  | "discount_percent"
  | "discount_expires_at"
  | "best_active_menu_item_discount_percent"
  | "is_vip"
  | "is_super_vip"
  | "schedule"
  | "operating_hours"
  | "has_whatsapp"
  | "driver_name"
  | "vehicle_capacity"
  | "vehicle_make"
  | "transport_type"
  | "vehicle_color"
  | "features"
  | "route"
  | "routes"
  | "description"
  | "ownership_verified"
>;
interface SearchBlogCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image_url: string | null;
}
// One tab per category. global_search returns three buckets (properties,
// services, blog); the property and service buckets are split here by
// is_for_sale/type and by `category`, so every category gets its own tab.
const PROPERTY_TABS = ["apartments", "hotels", "sales"] as const;
// "services" is what is left after the named categories (cleaning, handyman…).
const SERVICE_TABS = [
  "food",
  "entertainment",
  "transport",
  "employment",
  "services",
] as const;
type PropertyTab = (typeof PROPERTY_TABS)[number];
type ServiceTab = (typeof SERVICE_TABS)[number];
type SectionTab = PropertyTab | ServiceTab | "blog";
type ActiveTab = "all" | SectionTab;

const isPropertyTab = (tab: ActiveTab): tab is PropertyTab =>
  (PROPERTY_TABS as readonly string[]).includes(tab);
const isServiceTab = (tab: ActiveTab): tab is ServiceTab =>
  (SERVICE_TABS as readonly string[]).includes(tab);

function splitProperties(
  items: SearchListing[],
): Record<PropertyTab, SearchListing[]> {
  const rentals = items.filter((p) => !p.is_for_sale);
  return {
    apartments: rentals.filter((p) => p.type !== "hotel"),
    hotels: rentals.filter((p) => p.type === "hotel"),
    sales: items.filter((p) => p.is_for_sale),
  };
}

function splitServices(
  items: SearchService[],
): Record<ServiceTab, SearchService[]> {
  const byCategory = (category: string) =>
    items.filter((s) => s.category === category);
  const named = ["food", "entertainment", "transport", "employment"];
  return {
    food: byCategory("food"),
    entertainment: byCategory("entertainment"),
    transport: byCategory("transport"),
    employment: byCategory("employment"),
    services: items.filter((s) => !named.includes(s.category)),
  };
}

interface Props {
  /** The results for the current URL, computed by search/page.tsx. */
  properties: SearchListing[];
  services: SearchService[];
  blog: SearchBlogCard[];
  /** No result holds every keyword: these are the closest ones. */
  partial: boolean;
  statusCards: StatusCard[];
  // The URL's values for these results.
  initialLocation?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number | "";
  initialKeyword?: string;
  initialMode?: "rent" | "sale";
  initialFilters?: Filters;
}

interface SearchState {
  location: string;
  checkIn: string;
  checkOut: string;
  guests: number | "";
  keyword: string;
}

// Owns the search dropdown state (and the zone list only it renders), so
// opening a dropdown re-renders the hero alone, not the results below it.
function SearchHero({
  hasKeyword,
  mode,
  onModeChange,
  onSearch,
  searchState,
  advancedFilters,
  statusCards,
}: {
  hasKeyword: boolean;
  mode: "rent" | "sale";
  onModeChange: (next: "rent" | "sale") => void;
  onSearch: (sf: SearchFilters) => void;
  searchState: SearchState;
  advancedFilters: RentAdvancedFilters;
  statusCards: StatusCard[];
}) {
  const tLanding = useTranslations("Landing");
  const [activeDropdown, setActiveDropdown] = useState<ActiveDropdown>(null);
  const dropdownPortalRef = useRef<HTMLDivElement>(null);
  const dropdownBoundaryRef = useRef<HTMLDivElement>(null);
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
        <ScrollReveal>
          <h1 className="text-2xl font-black leading-[1.15] tracking-[-0.7px] text-white sm:text-[32px] lg:text-[50px] lg:leading-[50px] lg:tracking-[-1.25px]">
            {tLanding("trustedGuide")}{" "}
            <span className="text-[#38BDF8]">{tLanding("inBakuriani")}</span>
          </h1>
        </ScrollReveal>

        {!hasKeyword && (
          <div className="mt-6 flex justify-center">
            <RentBuyToggle value={mode} onChange={onModeChange} />
          </div>
        )}

        <div className="relative mt-6" data-testid="search-overlay-container">
          <SearchBox
            onSearch={onSearch}
            className="shadow-[var(--shadow-search)]"
            defaultLocation={searchState.location}
            defaultGuests={searchState.guests}
            defaultKeyword={searchState.keyword}
            defaultCheckIn={searchState.checkIn}
            defaultCheckOut={searchState.checkOut}
            dropdownPortalRef={dropdownPortalRef}
            dropdownBoundaryRef={dropdownBoundaryRef}
            filtersPortalRef={filtersPortalRef}
            filtersBoundaryRef={filtersBoundaryRef}
            onActiveDropdownChange={setActiveDropdown}
            zones={zones}
            advancedFilters={advancedFilters}
            sale={mode === "sale"}
          />

          {/* Permanently mounted (visibility toggled via CSS) so the portal
              target exists the instant the panel opens, instead of flashing
              a differently-styled fallback for a frame first. */}
          <div
            ref={filtersBoundaryRef}
            onMouseDown={(event) => event.stopPropagation()}
            className={cn(
              "absolute left-0 top-full z-50 mt-2 w-[700px] max-w-full overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)]",
              activeDropdown === "filters"
                ? "hidden animate-in fade-in-0 slide-in-from-top-2 duration-200 lg:block"
                : "hidden",
            )}
          >
            <div ref={filtersPortalRef} className="min-w-0" />
          </div>
          {activeDropdown === "calendar" ? (
            <div
              ref={dropdownBoundaryRef}
              onMouseDown={(event) => event.stopPropagation()}
              className="absolute left-0 top-full z-50 mt-2 hidden w-[760px] max-w-full lg:block"
            >
              <div ref={dropdownPortalRef} className="min-w-0" />
            </div>
          ) : null}
        </div>

        <div data-testid="search-status-cards">
          <StatusCards cards={statusCards} className="mt-8 sm:-mb-[42px]" />
        </div>
      </div>
    </section>
  );
}

export default function SearchPageClient({
  properties,
  services,
  blog,
  partial,
  statusCards,
  initialLocation = "",
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = "",
  initialKeyword = "",
  initialMode = "rent",
  initialFilters = DEFAULT_FILTERS,
}: Props) {
  const t = useTranslations("SearchPage");
  const tZones = useTranslations("Zones");
  // The form's state. Results come from the server for whatever the URL says.
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [searchState, setSearchState] = useState<SearchState>({
    location: initialLocation,
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    guests: initialGuests,
    keyword: initialKeyword,
  });
  const [mode, setMode] = useState<"rent" | "sale">(initialMode);
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileFilterDraft, setMobileFilterDraft] = useState<Filters | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const isFirstUrlSync = useRef(true);
  const hasObservedUrl = useRef(false);
  const skipNextUrlWrite = useRef(false);
  const lastWrittenQuery = useRef<string | null>(null);
  const router = useRouter();
  const urlSearchParams = useSearchParams();
  const urlQuery = urlSearchParams.toString();

  // Headings follow the results on screen, not what is still being typed.
  const hasKeyword = initialKeyword.length > 0;

  const searchBoxAdvancedFilters = useMemo<RentAdvancedFilters>(
    () =>
      normalizeRentFilters({
        priceMin: filters.priceMin === "" ? RENT_PRICE_MIN : filters.priceMin,
        priceMax: filters.priceMax === "" ? RENT_PRICE_MAX : filters.priceMax,
        bedrooms: filters.rooms,
        bathrooms: filters.bathrooms,
        capacity: searchState.guests === "" ? null : Number(searchState.guests),
        types: filters.types,
        amenities: filters.amenities,
        verifiedOnly: filters.verifiedOnly,
      }),
    [filters, searchState.guests],
  );

  useEffect(() => {
    if (isFirstUrlSync.current) {
      isFirstUrlSync.current = false;
      return;
    }
    if (skipNextUrlWrite.current) {
      skipNextUrlWrite.current = false;
      return;
    }
    const params = buildRentSearchParams(
      {
        ...searchState,
        advancedFilters: searchBoxAdvancedFilters,
      },
      mode,
    );
    // The helper clamps prices to the nightly 0–1000 range; write them as
    // typed, or a sale price is cut off.
    params.delete("price_min");
    params.delete("price_max");
    if (filters.priceMin !== "")
      params.set("price_min", String(filters.priceMin));
    if (filters.priceMax !== "")
      params.set("price_max", String(filters.priceMax));
    if (filters.areaMin !== "") params.set("area_min", String(filters.areaMin));
    if (filters.areaMax !== "") params.set("area_max", String(filters.areaMax));
    lastWrittenQuery.current = params.toString();
    startTransition(() =>
      router.replace(`/search?${params.toString()}`, { scroll: false }),
    );
  }, [searchState, mode, filters, router, searchBoxAdvancedFilters]);

  useEffect(() => {
    if (!hasObservedUrl.current) {
      hasObservedUrl.current = true;
      return;
    }
    if (lastWrittenQuery.current === urlQuery) {
      lastWrittenQuery.current = null;
      return;
    }

    const observedParams = new URLSearchParams(urlQuery);
    const parsed = parseRentSearchParams(observedParams);
    const advanced = parsed.values.advancedFilters;
    const parseOptionalNumber = (key: string): number | "" => {
      const raw = observedParams.get(key);
      if (!raw) return "";
      const value = Number(raw);
      return Number.isFinite(value) ? value : "";
    };

    skipNextUrlWrite.current = true;
    setMode(parsed.mode);
    setSearchState({
      location: parsed.values.location,
      checkIn: parsed.values.checkIn,
      checkOut: parsed.values.checkOut,
      guests: parsed.values.guests,
      keyword: parsed.values.keyword,
    });
    setFilters({
      priceMin: parseOptionalNumber("price_min"),
      priceMax: parseOptionalNumber("price_max"),
      rooms: advanced.bedrooms,
      bathrooms: advanced.bathrooms,
      areaMin: parseOptionalNumber("area_min"),
      areaMax: parseOptionalNumber("area_max"),
      types: advanced.types,
      amenities: advanced.amenities,
      verifiedOnly: advanced.verifiedOnly,
    });
    setActiveTab("all");
  }, [urlQuery]);

  const handleSearch = useCallback(
    (sf: SearchFilters) => {
      const adv = sf.advancedFilters;
      // The box shows prices clamped to the nightly range. One it did not
      // change keeps what the sidebar holds (a sale price, or over 1000).
      const price = (
        next: number,
        shown: number,
        previous: number | "",
        none: number,
      ) => (next === shown ? previous : next === none ? "" : next);
      setFilters((prev) => ({
        ...prev,
        priceMin: price(
          adv.priceMin,
          searchBoxAdvancedFilters.priceMin,
          prev.priceMin,
          RENT_PRICE_MIN,
        ),
        priceMax: price(
          adv.priceMax,
          searchBoxAdvancedFilters.priceMax,
          prev.priceMax,
          RENT_PRICE_MAX,
        ),
        rooms: adv.bedrooms,
        bathrooms: adv.bathrooms,
        types: adv.types,
        amenities: adv.amenities,
        verifiedOnly: adv.verifiedOnly,
      }));
      setSearchState({
        location: sf.location,
        checkIn: sf.checkIn,
        checkOut: sf.checkOut,
        guests: sf.guests,
        keyword: sf.keyword.trim(),
      });
      setActiveTab("all");
    },
    [searchBoxAdvancedFilters],
  );

  const handleModeChange = useCallback((newMode: "rent" | "sale") => {
    setMode(newMode);
    // A price per night means nothing as a sale price, and the other way round.
    setFilters((prev) => ({ ...prev, priceMin: "", priceMax: "" }));
  }, []);

  const hasActiveFilters =
    searchState.location !== "" ||
    searchState.checkIn !== "" ||
    searchState.guests !== "" ||
    filters.priceMin !== "" ||
    filters.priceMax !== "" ||
    filters.rooms !== null ||
    filters.bathrooms !== null ||
    filters.areaMin !== "" ||
    filters.areaMax !== "" ||
    filters.types.length > 0 ||
    filters.amenities.length > 0 ||
    filters.verifiedOnly;
  const resetAll = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchState((prev) => ({
      ...prev,
      location: "",
      checkIn: "",
      checkOut: "",
      guests: "",
    }));
  };

  const zone = FALLBACK_ZONES.find((z) => z.name_ka === initialLocation);
  const locationLabel = zone ? tZones(`${zone.slug}.name`) : initialLocation;
  const totalCount = properties.length;

  const kwPropertyGroups = useMemo(
    () => splitProperties(properties),
    [properties],
  );
  const kwServiceGroups = useMemo(
    () => splitServices(services),
    [services],
  );

  const tabCounts = useMemo(() => {
    const counts = {
      all: properties.length + services.length + blog.length,
      blog: blog.length,
    } as Record<ActiveTab, number>;
    for (const tab of PROPERTY_TABS) counts[tab] = kwPropertyGroups[tab].length;
    for (const tab of SERVICE_TABS) counts[tab] = kwServiceGroups[tab].length;
    return counts;
  }, [
    properties.length,
    services.length,
    blog.length,
    kwPropertyGroups,
    kwServiceGroups,
  ]);

  const tabLabels: Record<ActiveTab, string> = {
    all: t("tabAll"),
    apartments: t("tabProperties"),
    hotels: t("tabHotels"),
    sales: t("tabSales"),
    food: t("tabFood"),
    entertainment: t("tabEntertainment"),
    transport: t("tabTransport"),
    employment: t("tabEmployment"),
    services: t("tabServices"),
    blog: t("tabBlog"),
  };
  // Only categories that have a hit get a tab. New results (e.g. a mode switch)
  // can empty the selected one; fall back to "all" rather than an empty grid.
  const visibleTabs = (
    ["all", ...PROPERTY_TABS, ...SERVICE_TABS, "blog"] as const
  ).filter((tab) => tab === "all" || tabCounts[tab] > 0);
  const shownTab = visibleTabs.includes(activeTab) ? activeTab : "all";

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <SearchHero
        hasKeyword={hasKeyword}
        mode={mode}
        onModeChange={handleModeChange}
        onSearch={handleSearch}
        searchState={searchState}
        advancedFilters={searchBoxAdvancedFilters}
        statusCards={statusCards}
      />

      {/* From lg the status cards hang 42px below the hero (sm:-mb-[42px]);
          reserve that so the results start a full section gap below them. */}
      {statusCards.length > 0 && (
        <div aria-hidden="true" className="hidden lg:block lg:h-[42px]" />
      )}

      <section
        data-testid="listing-results"
        className="mx-auto w-full max-w-7xl px-4 py-12 lg:py-16"
      >
        <div className="flex gap-8">
          {/* Filter sidebar — only meaningful without a keyword */}
          {!hasKeyword && (
            <aside className="hidden w-[280px] shrink-0 lg:block">
              <div
                className="sticky top-[190px]"
                data-testid="search-filter-sidebar"
              >
                <h2 className="mb-4 text-[10px] font-bold uppercase tracking-[1px] text-[#94A3B8]">
                  {t("filters")}
                </h2>
                <FilterPanel
                  filters={filters}
                  onFilterChange={setFilters}
                  hideAmenities={mode === "sale"}
                />
              </div>
            </aside>
          )}

          <div className="min-w-0 flex-1">
            {!hasKeyword && (
              <div className="mb-4 flex items-center justify-between lg:hidden">
                <span className="text-[13px] font-medium leading-[20px] text-[#64748B]">
                  {t("resultsCount", { count: totalCount })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileFilterDraft({
                      ...filters,
                      types: [...filters.types],
                      amenities: [...filters.amenities],
                    });
                    setMobileFiltersOpen(true);
                  }}
                  className="min-h-11 gap-2 lg:min-h-0"
                  data-testid="search-results-mobile-filters"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {t("filters")}
                </Button>
              </div>
            )}

            {/* Heading */}
            {hasKeyword ? (
              <div className="mb-6">
                <h1 className="text-[26px] font-black leading-[32px] text-[#1E293B]">
                  {t("resultsFor", { keyword: initialKeyword })}
                </h1>
                <p className="mt-1 text-[13px] font-medium leading-[20px] text-[#64748B]">
                  {t("foundAcrossSections", { count: tabCounts.all })}
                </p>
              </div>
            ) : (
              <div className="mb-6 hidden items-center justify-between lg:flex">
                <div>
                  <h1 className="text-[26px] font-black leading-[32px] text-[#1E293B]">
                    {initialMode === "sale"
                      ? t("foundObjects", { count: totalCount })
                      : initialLocation
                        ? t("foundOffersAt", {
                            count: totalCount,
                            location: locationLabel,
                          })
                        : t("foundOffers", { count: totalCount })}
                  </h1>
                  <p className="mt-1 text-[13px] font-medium leading-[20px] text-[#64748B]">
                    {t("bestStaySubtitle")}
                  </p>
                </div>
              </div>
            )}

            {/* Tabs (keyword mode only) */}
            {hasKeyword && tabCounts.all > 0 && (
              // One scrolling row: up to ten tabs would wrap into several rows
              // on a phone. The baseline is an inset shadow because
              // overflow-x clips the usual -mb-px underline overlap.
              <div className="mb-6 flex gap-2 overflow-x-auto shadow-[inset_0_-1px_0_#E2E8F0] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {visibleTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "relative shrink-0 whitespace-nowrap px-4 py-3 text-[14px] font-semibold transition-colors",
                      shownTab === tab
                        ? "border-b-2 border-[#2563EB] text-[#2563EB]"
                        : "border-b-2 border-transparent text-[#64748B] hover:text-[#1E293B]",
                    )}
                  >
                    {tabLabels[tab]}{" "}
                    <span
                      className={cn(
                        "ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                        shownTab === tab
                          ? "bg-[#DBEAFE] text-[#2563EB]"
                          : "bg-[#F1F5F9] text-[#64748B]",
                      )}
                    >
                      {tabCounts[tab]}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {isPending && <SkierLoader variant="inline" />}

            {/* Empty state */}
            {!isPending &&
              (hasKeyword ? tabCounts.all === 0 : totalCount === 0) && (
                <EmptyState
                  onReset={hasActiveFilters ? resetAll : undefined}
                />
              )}
            {!isPending && partial && (
              <p
                data-testid="search-partial-matches"
                className="mb-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] font-medium text-[#92400E]"
              >
                {t("partialMatches")}
              </p>
            )}

            {/* Property-only path (no keyword) */}
            {!isPending && !hasKeyword && totalCount > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                <BannerSlot
                  placement="listing_top"
                  bare
                  className="col-span-full"
                />
                {interleaveSponsored(
                  properties.map((p, i) => (
                    <ScrollReveal key={p.id} delay={Math.min(i, 8) * 0.05}>
                      <PropertyCard
                        id={p.id}
                        createdAt={p.created_at}
                        title={p.title}
                        location={p.location}
                        photos={p.photos ?? []}
                        pricePerNight={
                          p.price_per_night ? Number(p.price_per_night) : null
                        }
                        sale={p}
                        capacity={p.capacity}
                        rooms={p.rooms}
                        isVip={p.is_vip ?? false}
                        isSuperVip={p.is_super_vip ?? false}
                        discountPercent={p.discount_percent ?? 0}
                        discountExpiresAt={p.discount_expires_at}
                        isForSale={p.is_for_sale ?? false}
                        paymentOptions={readPaymentOptions(p.house_rules)}
                        isOwnershipVerified={p.ownership_verified ?? false}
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

            {/* Keyword path: tab-specific rendering */}
            {!isPending && hasKeyword && tabCounts.all > 0 && (
              <KeywordResults
                activeTab={shownTab}
                onTabChange={setActiveTab}
                labels={tabLabels}
                propertyGroups={kwPropertyGroups}
                serviceGroups={kwServiceGroups}
                blogArr={blog}
              />
            )}
          </div>
        </div>

        <BottomSheet
          isOpen={mobileFiltersOpen}
          onClose={() => {
            setMobileFiltersOpen(false);
            setMobileFilterDraft(null);
          }}
          title={t("filters")}
          contentClassName="p-4 sm:p-5"
          footer={
            mobileFilterDraft ? (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="min-h-11 flex-1"
                  onClick={() =>
                    setMobileFilterDraft({
                      ...DEFAULT_FILTERS,
                      types: [],
                      amenities: [],
                    })
                  }
                  data-testid="results-mobile-filter-reset"
                >
                  {t("resetFilters")}
                </Button>
                <Button
                  className="min-h-11 flex-[1.4] bg-brand-accent text-white hover:bg-brand-accent-hover"
                  onClick={() => {
                    setFilters(mobileFilterDraft);
                    setMobileFiltersOpen(false);
                    setMobileFilterDraft(null);
                  }}
                  data-testid="results-mobile-filter-apply"
                >
                  {t("viewResults")}
                </Button>
              </div>
            ) : undefined
          }
        >
          {mobileFilterDraft && (
            <FilterPanel
              filters={mobileFilterDraft}
              onFilterChange={setMobileFilterDraft}
              variant="sheet"
              hideAmenities={mode === "sale"}
            />
          )}
        </BottomSheet>
      </section>
    </div>
  );
}

function EmptyState({ onReset }: { onReset?: () => void }) {
  const t = useTranslations("SearchPage");
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-[17px] font-black leading-[21px] text-[#1E293B]">
        {t("emptyTitle")}
      </p>
      <p className="mt-2 text-[13px] leading-[20px] text-[#64748B]">
        {t("emptyHint")}
      </p>
      {onReset && (
        <Button
          variant="outline"
          className="mt-4 min-h-11"
          onClick={onReset}
          data-testid="search-empty-reset"
        >
          {t("resetFilters")}
        </Button>
      )}
    </div>
  );
}

function KeywordResults({
  activeTab,
  onTabChange,
  labels,
  propertyGroups,
  serviceGroups,
  blogArr,
}: {
  activeTab: ActiveTab;
  onTabChange: (t: ActiveTab) => void;
  labels: Record<ActiveTab, string>;
  propertyGroups: Record<PropertyTab, SearchListing[]>;
  serviceGroups: Record<ServiceTab, SearchService[]>;
  blogArr: SearchBlogCard[];
}) {
  if (isPropertyTab(activeTab)) {
    return <PropertiesGrid items={propertyGroups[activeTab]} />;
  }
  if (isServiceTab(activeTab)) {
    return <ServicesGrid items={serviceGroups[activeTab]} />;
  }
  if (activeTab === "blog") {
    return <BlogGrid items={blogArr} />;
  }
  // "all": one section per category that has a hit
  return (
    <div className="flex flex-col gap-10">
      {PROPERTY_TABS.map(
        (tab) =>
          propertyGroups[tab].length > 0 && (
            <Section
              key={tab}
              title={labels[tab]}
              count={propertyGroups[tab].length}
              onSeeAll={() => onTabChange(tab)}
            >
              <PropertiesGrid items={propertyGroups[tab].slice(0, 6)} />
            </Section>
          ),
      )}
      {SERVICE_TABS.map(
        (tab) =>
          serviceGroups[tab].length > 0 && (
            <Section
              key={tab}
              title={labels[tab]}
              count={serviceGroups[tab].length}
              onSeeAll={() => onTabChange(tab)}
            >
              <ServicesGrid items={serviceGroups[tab].slice(0, 6)} />
            </Section>
          ),
      )}
      {blogArr.length > 0 && (
        <Section
          title={labels.blog}
          count={blogArr.length}
          onSeeAll={() => onTabChange("blog")}
        >
          <BlogGrid items={blogArr.slice(0, 4)} />
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  count,
  onSeeAll,
  children,
}: {
  title: string;
  count: number;
  onSeeAll: () => void;
  children: React.ReactNode;
}) {
  const t = useTranslations("SearchPage");
  return (
    <section>
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-[18px] font-black text-[#1E293B]">
          {title}{" "}
          <span className="ml-1 text-[13px] font-semibold text-[#64748B]">
            ({count})
          </span>
        </h2>
        {count > 6 && (
          <button
            type="button"
            onClick={onSeeAll}
            className="text-[13px] font-bold text-[#2563EB] hover:underline"
          >
            {t("seeAll")}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function PropertiesGrid({ items }: { items: SearchListing[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
      {items.map((p, i) => (
        <ScrollReveal key={p.id} delay={Math.min(i, 8) * 0.05}>
          <PropertyCard
            id={p.id}
            createdAt={p.created_at}
            title={p.title}
            location={p.location}
            photos={p.photos ?? []}
            pricePerNight={p.price_per_night ? Number(p.price_per_night) : null}
            sale={p}
            capacity={p.capacity}
            rooms={p.rooms}
            isVip={p.is_vip ?? false}
            isSuperVip={p.is_super_vip ?? false}
            discountPercent={p.discount_percent ?? 0}
            discountExpiresAt={p.discount_expires_at}
            isForSale={p.is_for_sale ?? false}
            paymentOptions={readPaymentOptions(p.house_rules)}
            isOwnershipVerified={p.ownership_verified ?? false}
          />
        </ScrollReveal>
      ))}
    </div>
  );
}

function ServicesGrid({ items }: { items: SearchService[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
      {items.map((s, i) => (
        <ScrollReveal key={s.id} delay={Math.min(i, 8) * 0.05}>
          <ServiceCard
            id={s.id}
            createdAt={s.created_at}
            title={s.title}
            category={s.category}
            location={s.location}
            photos={s.photos ?? []}
            price={s.price ? Number(s.price) : null}
            priceUnit={s.price_unit}
            discountPercent={
              s.category === "food"
                ? (s.best_active_menu_item_discount_percent ?? 0)
                : (s.discount_percent ?? 0)
            }
            discountExpiresAt={
              s.category === "food" ? null : s.discount_expires_at
            }
            isVip={s.is_vip ?? false}
            isSuperVip={s.is_super_vip ?? false}
            schedule={s.schedule}
            operatingHours={s.operating_hours}
            phone={null}
            hasWhatsapp={s.has_whatsapp ?? false}
            driverName={s.driver_name}
            vehicleCapacity={s.vehicle_capacity}
            vehicleMake={s.vehicle_make}
            transportType={s.transport_type}
            vehicleColor={s.vehicle_color}
            features={s.features}
            route={s.route}
            routes={s.routes}
            description={s.description}
            isOwnershipVerified={s.ownership_verified ?? false}
          />
        </ScrollReveal>
      ))}
    </div>
  );
}

function BlogGrid({ items }: { items: SearchBlogCard[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6">
      {items.map((post, i) => (
        <ScrollReveal key={post.id} delay={Math.min(i, 8) * 0.05} className="h-full">
          <Link
            href={`/blog/${post.slug}`}
            data-blog-card
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-shadow hover:shadow-lg"
          >
            {post.image_url ? (
              <div className="relative h-48 w-full">
                <Image
                  src={post.image_url}
                  alt={post.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                  sizes="(min-width: 640px) 50vw, 100vw"
                />
              </div>
            ) : (
              <div className="h-48 w-full bg-gradient-to-br from-[#DBEAFE] to-[#F1F5F9]" />
            )}
            <div className="p-5">
              <h3 className="line-clamp-2 text-[16px] font-black text-[#1E293B]">
                {post.title}
              </h3>
              {post.excerpt && (
                <p className="mt-2 line-clamp-3 text-[13px] leading-5 text-[#64748B]">
                  {blogSnippet(post.excerpt)}
                </p>
              )}
            </div>
          </Link>
        </ScrollReveal>
      ))}
    </div>
  );
}
