"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { parseISO } from "date-fns";
import {
  ArrowLeft,
  MapPin,
  Star,
  Users,
  BedDouble,
  Bath,
  Maximize,
  Eye,
  UtensilsCrossed,
  CigaretteOff,
  PawPrint,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { PhotoGallery } from "@/components/detail/PhotoGallery";
import { BookingSidebar } from "@/components/booking/BookingSidebar";
import { SkierLoader } from "@/components/shared/SkierLoader";
import LazyOnVisible from "@/components/shared/LazyOnVisible";
import ZoneLocationLink from "@/components/maps/ZoneLocationLink";

const BakurianiMap = dynamic(
  () =>
    import("@/components/maps/BakurianiMap").then((mod) =>
      mod.canvasReady.then(() => mod),
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] items-center justify-center rounded-2xl bg-[#F1F5F9]">
        <SkierLoader variant="inline" />
      </div>
    ),
  },
);
import { type CalendarDate } from "@/components/booking/CalendarGrid";
import { AvailabilityCalendar } from "@/components/booking/AvailabilityCalendar";
import type { Tables } from "@/lib/types/database";
import type { ListingUploader } from "@/lib/data/uploaderListings";
import { MobileStickyCTA } from "@/components/shared/MobileStickyCTA";
import { OwnershipVerifiedBadge } from "@/components/shared/OwnershipVerifiedBadge";
import { useMoney } from "@/lib/currency/client";
import { formatPricePerNight } from "@/lib/utils/format";
import { NIGHT_LABELS } from "@/lib/utils/format-locale-labels";
import { enterUp, enterLeft } from "@/lib/utils/enterAnimation";
import { applyDiscount } from "@/lib/utils/pricing";
import { useListingViewCount } from "@/lib/hooks/useListingViewCount";
import PendingReviewBanner from "@/components/listing/PendingReviewBanner";
import BannerSlot from "@/components/banners/BannerSlot";
import PropertyAmenities from "@/components/detail/PropertyAmenities";
import HostLanguages from "@/components/detail/HostLanguages";
import HotelRooms from "@/components/detail/HotelRooms";
import {
  defaultRoomIndex,
  hotelRoomsSummary,
  parseHotelRooms,
  roomPriceOverrides,
} from "@/lib/hotel-rooms";
import {
  previewContactPhone,
  previewContactWhatsapp,
} from "@/lib/utils/preview-contact";

type PropertyWithOwner = Tables<"properties"> & {
  profiles: Tables<"profiles"> | null;
  has_whatsapp?: boolean;
  /** Ownership badge (C39); absent on base-table preview reads. */
  ownership_verified?: boolean;
};

interface CalendarBlock {
  date: string;
  status: string;
}

interface PriceOverrideRow {
  date: string;
  price: number;
}

interface Props {
  property: PropertyWithOwner;
  isPending?: boolean;
  calendarBlocks: CalendarBlock[];
  priceOverrides?: PriceOverrideRow[];
  /** The host's public listings (C68); absent on the preview path. */
  uploader?: ListingUploader | null;
}

export default function HotelDetailClient({
  property,
  isPending = false,
  calendarBlocks,
  priceOverrides = [],
  uploader = null,
}: Props) {
  const t = useTranslations("HotelDetail");
  const tDetail = useTranslations("PropertyDetail");
  const tRules = useTranslations("HouseRules");
  const tShared = useTranslations("Shared");
  const locale = useLocale();
  const money = useMoney();
  const router = useRouter();
  const [selectedRange, setSelectedRange] = useState<{
    start: Date | null;
    end: Date | null;
  }>({ start: null, end: null });

  const views = useListingViewCount(
    "property",
    property.id,
    property.views_count,
  );

  const owner = property.profiles;
  const amenities = (property.amenities ?? []) as string[];
  const houseRulesObj = (property.house_rules ?? {}) as Record<string, unknown>;
  const smokingRule =
    typeof houseRulesObj.smoking === "boolean"
      ? (houseRulesObj.smoking as boolean)
      : null;
  const petsRule =
    typeof houseRulesObj.pets === "boolean"
      ? (houseRulesObj.pets as boolean)
      : null;
  const mealsIncludedRule =
    typeof houseRulesObj.meals_included === "boolean"
      ? (houseRulesObj.meals_included as boolean)
      : null;
  const houseRulesLabels: Record<string, string> = {
    check_in: tRules("checkIn"),
    check_out: tRules("checkOut"),
  };
  const extraHouseRules = Object.entries(houseRulesObj)
    .filter(([key]) => key in houseRulesLabels)
    .map(([key, value]) => {
      const label = houseRulesLabels[key] ?? key;
      if (typeof value === "boolean")
        return `${label}: ${value ? tRules("yes") : tRules("no")}`;
      return `${label}: ${value}`;
    });
  const showHouseRules =
    smokingRule !== null ||
    petsRule !== null ||
    mealsIncludedRule !== null ||
    extraHouseRules.length > 0;

  const parsedCalendarDates = useMemo(
    () =>
      calendarBlocks.map((block) => ({
        // Parse date-only strings (YYYY-MM-DD) as LOCAL midnight. `new Date(str)`
        // would parse them as UTC midnight, which shifts the day back for viewers
        // west of UTC and makes booked dates render as available in the local-time
        // calendar grid (AvailabilityCalendar / BookingSidebar match local days).
        date: parseISO(block.date),
        status: block.status as "available" | "booked" | "blocked",
      })),
    [calendarBlocks],
  );
  const calendarDates: CalendarDate[] = parsedCalendarDates;
  const hotelRooms = useMemo(
    () => parseHotelRooms(property.hotel_rooms),
    [property.hotel_rooms],
  );
  // "სულ N ნომერი" by the rooms heading, only with 2+ room types.
  const roomsSummary =
    hotelRooms.length > 1 ? hotelRoomsSummary(hotelRooms) : null;
  // With 2+ room types the guest picks the room the sidebar prices (C45). It
  // opens on the room at the listing's own price, the price it always showed.
  const listingPrice = Number(property.price_per_night);
  const [roomIndex, setRoomIndex] = useState(() =>
    defaultRoomIndex(hotelRooms, listingPrice),
  );
  const pickedRoom =
    hotelRooms.length > 1 ? (hotelRooms[roomIndex] ?? null) : null;
  // The sidebar and the mobile sticky bar show this one nightly price, so the
  // bar follows the picked room too. Read only where price_per_night is set.
  const nightlyPrice = pickedRoom?.price ?? listingPrice;
  const sidebarPriceOverrides = useMemo(
    () =>
      pickedRoom
        ? roomPriceOverrides(priceOverrides, pickedRoom.price, listingPrice)
        : priceOverrides,
    [pickedRoom, priceOverrides, listingPrice],
  );
  const hotelStars = property.hotel_stars ?? 0;
  // Stable across re-renders (a date click, a lightbox open): the map rebuilds
  // every marker whenever this array's identity changes.
  const mapMarkers = useMemo(
    () => [
      {
        id: property.id,
        title: property.title,
        price: Number(property.price_per_night ?? 0),
        lat: Number(property.location_lat),
        lng: Number(property.location_lng),
        isVip: property.is_vip ?? false,
        isSuperVip: property.is_super_vip ?? false,
        photo: Array.isArray(property.photos)
          ? (property.photos[0] as string)
          : undefined,
      },
    ],
    [property],
  );
  // MobileStickyCTA prints the string it is given, so its price converts here
  // (C55), keeping formatPricePerNight's " / <night>" tail.
  const stickyPrice =
    property.price_per_night != null
      ? money.converted(
          applyDiscount(
            nightlyPrice,
            property.discount_percent,
            property.discount_expires_at,
          ),
          "GEL",
        )
      : null;

  const handleDateClick = (date: Date) => {
    if (!selectedRange.start || (selectedRange.start && selectedRange.end)) {
      setSelectedRange({ start: date, end: null });
    } else {
      if (date > selectedRange.start) {
        setSelectedRange({ start: selectedRange.start, end: date });
      } else {
        setSelectedRange({ start: date, end: null });
      }
    }
  };

  const handleRangeChange = (range: {
    start: Date | null;
    end: Date | null;
  }) => {
    setSelectedRange(range);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-[calc(var(--mobile-detail-clearance)+env(safe-area-inset-bottom))] sm:py-8 lg:pb-8">
      {isPending && <PendingReviewBanner />}
      <button
        style={enterUp()}
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1.5 text-sm text-[#64748B] transition-colors hover:text-[#1E293B]"
      >
        <ArrowLeft className="h-4 w-4" />
        {tShared("back")}
      </button>

      <div style={enterUp(0.1)} className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-md bg-brand-accent-light px-2 py-0.5 text-xs font-medium text-brand-accent">
                {t("hotel")}
              </span>
              {hotelStars > 0 && (
                <span
                  role="img"
                  aria-label={t("starsAria", { count: hotelStars })}
                  className="inline-flex items-center gap-0.5"
                >
                  {Array.from({ length: hotelStars }, (_, i) => (
                    <Star
                      key={i}
                      className="h-3.5 w-3.5 fill-[#EAB308] text-[#EAB308]"
                    />
                  ))}
                </span>
              )}
              {property.is_super_vip && (
                <span className="rounded bg-brand-vip-super px-2 py-1 text-[10px] font-black uppercase tracking-[0.25px] text-white">
                  Super VIP
                </span>
              )}
              {property.is_vip && !property.is_super_vip && (
                <span className="rounded bg-brand-vip px-2 py-1 text-[10px] font-black uppercase tracking-[0.25px] text-white">
                  VIP
                </span>
              )}
            </div>
            <h1 className="text-[28px] font-black leading-[34px] text-[#1E293B] sm:text-[34px] sm:leading-[42px]">
              {property.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-[14px] text-[#64748B]">
              <ZoneLocationLink
                location={property.location}
                lat={property.location_lat}
                lng={property.location_lng}
                className="font-medium"
                iconClassName="text-[#2563EB]"
              />
              <span className="flex items-center gap-1.5 font-medium">
                <Eye className="h-4 w-4" />
                {tDetail("views", { count: views })}
              </span>
              {property.listing_number ? (
                <span className="font-medium">
                  {tShared("listingId", { id: String(property.listing_number) })}
                </span>
              ) : null}
            </div>
            {property.ownership_verified === true && (
              <OwnershipVerifiedBadge variant="detail" className="mt-3" />
            )}
          </div>
        </div>
      </div>

      <div>
        <PhotoGallery
          photos={property.photos ?? []}
          title={property.title}
          propertyId={property.id}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8 pt-4">
          {/* Quick specs — pill badges per Figma, only for a hotel without
              room types. One with them gives guests, beds, area and count in
              each room card; the hotel-wide sums here read as one room's. */}
          {hotelRooms.length === 0 && (
            <div style={enterUp(0.18)}>
              <div className="flex flex-wrap gap-2">
                {property.rooms != null && (
                  <span
                    data-testid="property-quick-spec-rooms"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-[7px] text-[13px] font-medium text-[#334155]"
                  >
                    <BedDouble className="h-4 w-4 text-brand-accent" />
                    {t("roomsCount", { count: property.rooms })}
                  </span>
                )}
                {property.bathrooms != null && (
                  <span
                    data-testid="property-quick-spec-bathrooms"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-[7px] text-[13px] font-medium text-[#334155]"
                  >
                    <Bath className="h-4 w-4 text-brand-accent" />
                    {tDetail("bathrooms", { count: property.bathrooms })}
                  </span>
                )}
                {property.capacity != null && (
                  <span
                    data-testid="property-quick-spec-guests"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-[7px] text-[13px] font-medium text-[#334155]"
                  >
                    <Users className="h-4 w-4 text-brand-accent" />
                    {tDetail("guests", { count: property.capacity })}
                  </span>
                )}
                {property.area_sqm != null && (
                  <span
                    data-testid="property-quick-spec-area"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-[7px] text-[13px] font-medium text-[#334155]"
                  >
                    <Maximize className="h-4 w-4 text-brand-accent" />
                    {tDetail("areaSqm", { area: property.area_sqm })}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {property.description && (
            <div style={enterUp(0.2)}>
              <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
                {tDetail("description")}
              </h2>
              <p className="text-[15px] font-medium leading-[27px] text-[#475569] whitespace-pre-line">
                {property.description}
              </p>
            </div>
          )}

          {/* Rooms (C45) */}
          {hotelRooms.length > 0 && (
            <div style={enterUp(0.22)}>
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-[20px] font-black leading-[30px] text-[#0F172A]">
                  {t("roomsTitle")}
                </h2>
                {roomsSummary && (
                  <span
                    data-testid="hotel-rooms-total"
                    className="text-[14px] font-medium text-[#64748B]"
                  >
                    {t("roomsTotal", { count: roomsSummary.totalRooms })}
                  </span>
                )}
              </div>
              <HotelRooms
                rooms={hotelRooms}
                discountPercent={property.discount_percent}
                discountExpiresAt={property.discount_expires_at}
              />
            </div>
          )}

          {/* Amenities */}
          {amenities.length > 0 && (
            <div style={enterUp(0.25)}>
              <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
                {tDetail("amenitiesTitle")}
              </h2>
              <PropertyAmenities amenities={amenities} />
            </div>
          )}

          <HostLanguages value={houseRulesObj.hosting_langs} />

          {/* Location with Map */}
          <div style={enterUp(0.3)}>
            <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
              {tDetail("exactLocation")}
            </h2>
            <p className="mb-3 flex items-center gap-1.5 text-[14px] font-medium text-[#64748B]">
              <MapPin className="h-4 w-4 shrink-0 text-[#F97316]" />
              {property.location}
            </p>
            {property.location_lat && property.location_lng ? (
              <div className="h-[300px] overflow-hidden rounded-2xl border border-[#E2E8F0]">
                <LazyOnVisible className="h-full w-full">
                  <BakurianiMap
                    className="h-full w-full"
                    center={{
                      lat: Number(property.location_lat),
                      lng: Number(property.location_lng),
                    }}
                    properties={mapMarkers}
                    zoom={15}
                    showRouteButton
                  />
                </LazyOnVisible>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-[13px] text-[#94A3B8]">
                {tDetail("noCoordinates")}
              </div>
            )}
          </div>

          {/* House Rules */}
          {showHouseRules && (
            <div style={enterUp(0.33)}>
              <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
                {t("hotelRulesTitle")}
              </h2>
              {(smokingRule !== null ||
                petsRule !== null ||
                mealsIncludedRule !== null) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {smokingRule !== null && (
                    <HouseRuleCard
                      icon={<CigaretteOff className="h-5 w-5 text-[#EF4444]" />}
                      label={tRules("smoking")}
                      value={smokingRule}
                    />
                  )}
                  {petsRule !== null && (
                    <HouseRuleCard
                      icon={<PawPrint className="h-5 w-5 text-[#16A34A]" />}
                      label={tRules("pets")}
                      value={petsRule}
                    />
                  )}
                  {mealsIncludedRule !== null && (
                    <HouseRuleCard
                      icon={
                        <UtensilsCrossed className="h-5 w-5 text-[#F59E0B]" />
                      }
                      label={tRules("mealsIncluded")}
                      value={mealsIncludedRule}
                      trueLabel={tRules("included")}
                      falseLabel={tRules("notIncluded")}
                    />
                  )}
                </div>
              )}
              {extraHouseRules.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {extraHouseRules.map((rule, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-[14px] text-[#64748B]"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent" />
                      {String(rule)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Calendar */}
          <div style={enterUp(0.35)}>
            <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
              {tDetail("freeDates")}
            </h2>
            <AvailabilityCalendar
              dates={calendarDates}
              selectedRange={selectedRange}
              onDateClick={handleDateClick}
            />
          </div>
        </div>

        {/* Sidebar — lg sticky offsets mirror Navbar primary (91px) + category rail (94px) */}
        <div
          style={enterLeft(0.2)}
          id="booking-sidebar"
          className="lg:sticky lg:top-[calc(91px+94px+12px)] lg:self-start lg:max-h-[calc(100vh-(91px+94px)-24px)] lg:overflow-y-auto lg:pr-1"
        >
          {property.price_per_night != null && (
            <BookingSidebar
              pricePerNight={nightlyPrice}
              minBookingDays={property.min_booking_days ?? 0}
              ownerName={owner?.display_name ?? t("hotel")}
              uploader={uploader}
              ownerAvatar={owner?.avatar_url ?? null}
              isOwnerVerified={owner?.is_verified ?? false}
              ownerPhone={previewContactPhone(property)}
              hasWhatsapp={property.has_whatsapp ?? false}
              ownerWhatsapp={previewContactWhatsapp(property)}
              propertyId={property.id}
              selectedRange={selectedRange}
              onRangeChange={handleRangeChange}
              calendarDates={parsedCalendarDates}
              maxGuests={property.capacity ?? 10}
              // A room's price is per room and night (C45); hotels without
              // rooms keep the per-person estimate they always had.
              perPersonPricing={hotelRooms.length === 0}
              priceOverrides={sidebarPriceOverrides}
              discountPercent={property.discount_percent}
              discountExpiresAt={property.discount_expires_at}
              roomPicker={
                pickedRoom
                  ? {
                      rooms: hotelRooms,
                      selected: roomIndex,
                      onSelect: setRoomIndex,
                    }
                  : undefined
              }
            />
          )}
        </div>

        <BannerSlot placement="detail_sidebar" className="lg:col-start-3" />
      </div>

      {property.price_per_night != null && (
        <MobileStickyCTA
          primary={
            stickyPrice
              ? `${stickyPrice} / ${NIGHT_LABELS[locale]}`
              : formatPricePerNight(
                  Math.round(
                    applyDiscount(
                      nightlyPrice,
                      property.discount_percent,
                      property.discount_expires_at,
                    ),
                  ),
                  locale,
                )
          }
          secondary={property.location ?? undefined}
          ctaLabel={tDetail("book")}
          onClick={() =>
            document
              .getElementById("booking-sidebar")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          tone="booking"
        />
      )}
    </div>
  );
}

function HouseRuleCard({
  icon,
  label,
  value,
  trueLabel,
  falseLabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: boolean;
  trueLabel?: string;
  falseLabel?: string;
}) {
  const tRules = useTranslations("HouseRules");
  const resolvedTrue = trueLabel ?? tRules("allowed");
  const resolvedFalse = falseLabel ?? tRules("forbidden");
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          {label}
        </span>
        <span className="text-[15px] font-bold leading-snug text-[#0F172A]">
          {value ? resolvedTrue : resolvedFalse}
        </span>
      </div>
    </div>
  );
}
