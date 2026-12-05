"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { CigaretteOff, PawPrint, Star, UtensilsCrossed } from "lucide-react";
import {
  WizardShell,
  WizardSection,
  WizardFooter,
} from "@/components/forms/WizardShell";
import PhotoUploader from "@/components/forms/PhotoUploader";
import HotelRoomsEditor from "@/components/forms/HotelRoomsEditor";
import PhoneInput from "@/components/forms/PhoneInput";
import AvailabilityWizardStep from "@/components/forms/AvailabilityWizardStep";
import FastFillPriceDialog from "@/components/forms/FastFillPriceDialog";
import NumberField from "@/components/shared/NumberField";
import { StyledSelect } from "@/components/ui/styled-select";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/hooks/useAuth";
import { useActiveZones } from "@/lib/zones/client";
import { AMENITY_GROUPS, HOSTING_LANGS } from "@/lib/constants/listing-options";
import { createClient } from "@/lib/supabase/client";
import { formatSupabaseError } from "@/lib/utils/formatSupabaseError";
import {
  isValidContactPhone,
  isValidPhone,
  sanitizeCadastralCode,
  sanitizeGePhone,
  toStoredPhone,
} from "@/lib/utils/number";
import {
  useCadastralTaken,
  isCadastralDuplicateError,
} from "@/lib/hooks/useCadastralTaken";
import type { Enums } from "@/lib/types/database";
import { SkierLoader } from "@/components/shared/SkierLoader";
import { AvailabilityStatus, buildNext30Days } from "@/lib/utils/availability";
import {
  scrollToField,
  scrollToFirstInvalid,
} from "@/lib/forms/scroll-to-error";
import { cn } from "@/lib/utils";
import {
  contentChangeErrorKey,
  isContentChangeError,
  submitContentChange,
} from "@/lib/content-change/client";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/utils/format";
import { ownershipVerificationUrl } from "@/lib/utils/listingUrls";
import {
  checkHotelRoomDrafts,
  draftFromRoom,
  emptyRoomDraft,
  hotelRoomsSummary,
  parseHotelRooms,
  type HotelRoomDraft,
  type HotelRoomsCheck,
} from "@/lib/hotel-rooms";
import {
  deriveMembershipState,
  isRentalMembershipRequiredError,
  rentalPostingGate,
  type RentalPostingGate,
} from "@/lib/membership/plans";

// The owner's list (C13). Studio is no longer offered for new listings; an
// existing studio opened for editing keeps it (propertyTypeOptions below).
const PROPERTY_TYPES: Enums<"property_type">[] = [
  "flat",
  "apartment",
  "hotel",
  "cottage",
  "villa",
  "house",
];

const STEP_TITLE_KEYS = [
  "basicInfo",
  "detailsLocation",
  "amenitiesDetails",
  "priceAvailability",
  "photosContact",
] as const;

function buildDefaultAvailability(): Map<string, AvailabilityStatus> {
  return buildNext30Days().reduce((acc, d) => {
    acc.set(d, "available");
    return acc;
  }, new Map<string, AvailabilityStatus>());
}

const TITLE_MAX = 100;

const ExactLocationPicker = dynamic(
  () => import("@/components/maps/ExactLocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-xl bg-[#E2E8F0]">
        <SkierLoader variant="inline" />
      </div>
    ),
  },
);

export default function CreateRentalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[320px] items-center justify-center">
          <SkierLoader variant="inline" />
        </div>
      }
    >
      <CreateRentalPageInner />
    </Suspense>
  );
}

function CreateRentalPageInner() {
  const t = useTranslations("CreateRental");
  const tShared = useTranslations("CreateShared");
  const tOpts = useTranslations("ListingOptions");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditMode = !!editId;
  const { user } = useAuth();
  const supabase = createClient();
  const { zones } = useActiveZones();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  // Field to scroll to once step 0 is back on screen after a server error. The
  // step content is in AnimatePresence mode="wait", so step 0 mounts only after
  // the current step's exit animation — flushed from onExitComplete below.
  const pendingScrollRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [hydrating, setHydrating] = useState(isEditMode);
  // Posting a rental needs an active seasonal membership; the
  // properties_require_rental_membership trigger enforces it on insert. Create
  // mode checks up front so the owner learns before filling in every step and
  // uploading photos. null = unknown, which never blocks (the trigger decides).
  const [posting, setPosting] = useState<{
    gate: RentalPostingGate;
    startsAt: string | null;
  } | null>(null);
  const postingBlocked =
    !isEditMode && posting !== null && posting.gate !== "allowed";

  // Step 1: basics. A ?type= link (e.g. ?type=hotel) presets the type.
  const [propertyType, setPropertyType] = useState<Enums<"property_type">>(
    () =>
      PROPERTY_TYPES.find((type) => type === searchParams.get("type")) ??
      "apartment",
  );
  const isHotel = propertyType === "hotel";
  const propertyTypeOptions = PROPERTY_TYPES.includes(propertyType)
    ? PROPERTY_TYPES
    : [...PROPERTY_TYPES, propertyType];
  const [location, setLocation] = useState("");
  const [cadastralCode, setCadastralCode] = useState("");
  const [cadastralCodePublic, setCadastralCodePublic] = useState(false);
  const cadastralTaken = useCadastralTaken(cadastralCode, editId);
  const [description, setDescription] = useState("");

  // Step 2: details + map
  const [title, setTitle] = useState("");
  const [exactLocation, setExactLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  // Step 3: amenities + dimensions + house rules
  const [rooms, setRooms] = useState("");
  const [capacity, setCapacity] = useState("");
  const [areaSqm, setAreaSqm] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    "ski_storage",
  ]);
  const [smokingAllowed, setSmokingAllowed] = useState<boolean | null>(null);
  const [petsAllowed, setPetsAllowed] = useState<boolean | null>(null);
  const [mealsIncluded, setMealsIncluded] = useState<boolean | null>(null);
  // Hotels only (C45): stars and the room list replace rooms/guests/area.
  const [hotelStars, setHotelStars] = useState<number | null>(null);
  const [hotelRooms, setHotelRooms] = useState<HotelRoomDraft[]>(() => [
    emptyRoomDraft("room-1"),
  ]);
  // Edit mode: the stored type, so leaving "hotel" clears stars and rooms.
  const loadedTypeRef = useRef<Enums<"property_type"> | null>(null);

  // Step 4: availability (next 30 days)
  const [availability, setAvailability] = useState<
    Map<string, AvailabilityStatus>
  >(buildDefaultAvailability);
  const [bookedDates, setBookedDates] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  // Baseline captured at hydration so edit-mode only writes changed days.
  const availabilityBaselineRef = useRef<Map<string, AvailabilityStatus>>(
    new Map(),
  );
  // Per-day price overrides (date → absolute price). Absent = base price.
  const [priceOverrides, setPriceOverrides] = useState<Map<string, number>>(
    () => new Map(),
  );
  const priceOverridesBaselineRef = useRef<Map<string, number>>(new Map());
  // Quick fill ("სწრაფი შევსება"): a new listing is asked its price once, on
  // its first arrival at the price step; the step's button reopens the dialog.
  const [fastFillOpen, setFastFillOpen] = useState(false);
  const fastFillAskedRef = useRef(false);

  // Step 5: pricing + contact + photos
  // A new listing starts without a price: the quick-fill dialog or the field
  // asks for it, so nothing is published at a price the owner never chose.
  const [pricePerNight, setPricePerNight] = useState("");
  const [minBookingDays, setMinBookingDays] = useState("3");
  const [hostingLangs, setHostingLangs] = useState<string[]>(["ka"]);
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  // The saved row's photos (edit mode): the uploader never deletes them (C5).
  const [savedPhotos, setSavedPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!editId || !user) return;
    let cancelled = false;

    (async () => {
      // Availability and price overrides for the next-30-day window don't
      // depend on the property row, so both reads start with it; they are
      // still applied only after the row (the ownership check) has loaded.
      // The .catch()es only mark them handled for the early returns.
      const windowDates = buildNext30Days();
      const startIso = windowDates[0];
      const endIso = windowDates[windowDates.length - 1];
      const blocksQuery = Promise.resolve(
        supabase
          .from("calendar_blocks")
          .select("date, status")
          .eq("property_id", editId)
          .gte("date", startIso)
          .lte("date", endIso),
      );
      blocksQuery.catch(() => {});
      const overridesQuery = Promise.resolve(
        supabase
          .from("price_overrides")
          .select("date, price")
          .eq("property_id", editId)
          .gte("date", startIso)
          .lte("date", endIso),
      );
      overridesQuery.catch(() => {});

      const { data, error: fetchError } = await supabase
        .from("properties")
        .select("*")
        .eq("id", editId)
        .eq("owner_id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (fetchError || !data) {
        setError(t("notFound"));
        setHydrating(false);
        return;
      }

      setPropertyType((data.type ?? "apartment") as Enums<"property_type">);
      loadedTypeRef.current = data.type;
      setHotelStars(data.hotel_stars ?? null);
      const storedRooms = parseHotelRooms(data.hotel_rooms);
      if (storedRooms.length > 0) {
        setHotelRooms(
          storedRooms.map((room) => draftFromRoom(room, crypto.randomUUID())),
        );
      }
      setLocation(data.location ?? "");
      setCadastralCode(data.cadastral_code ?? "");
      setCadastralCodePublic(data.cadastral_code_public ?? false);
      setDescription(data.description ?? "");
      setTitle(data.title ?? "");
      if (data.location_lat != null && data.location_lng != null) {
        setExactLocation({
          lat: Number(data.location_lat),
          lng: Number(data.location_lng),
        });
      }
      setRooms(data.rooms != null ? String(data.rooms) : "");
      setCapacity(data.capacity != null ? String(data.capacity) : "");
      setAreaSqm(data.area_sqm != null ? String(data.area_sqm) : "");
      setBathrooms(data.bathrooms != null ? String(data.bathrooms) : "");
      setSelectedAmenities(
        Array.isArray(data.amenities)
          ? (data.amenities as unknown[]).filter(
              (v): v is string => typeof v === "string",
            )
          : [],
      );
      setPricePerNight(
        data.price_per_night != null ? String(data.price_per_night) : "",
      );
      setMinBookingDays(
        data.min_booking_days != null ? String(data.min_booking_days) : "3",
      );
      const rules =
        data.house_rules && typeof data.house_rules === "object"
          ? (data.house_rules as Record<string, unknown>)
          : {};
      if (Array.isArray(rules.hosting_langs)) {
        setHostingLangs(
          (rules.hosting_langs as unknown[]).filter(
            (v): v is string => typeof v === "string",
          ),
        );
      }
      if (typeof rules.smoking === "boolean") setSmokingAllowed(rules.smoking);
      if (typeof rules.pets === "boolean") setPetsAllowed(rules.pets);
      if (typeof rules.meals_included === "boolean")
        setMealsIncluded(rules.meals_included);
      setPhone(sanitizeGePhone(data.phone));
      setWhatsapp(sanitizeGePhone(data.whatsapp));
      const storedPhotos = Array.isArray(data.photos) ? data.photos : [];
      setPhotos(storedPhotos);
      setSavedPhotos([
        ...storedPhotos,
        ...storedRooms.flatMap((room) => room.photos),
      ]);

      // Hydrate availability for the next-30-day window from existing rows
      const { data: blocks } = await blocksQuery;

      if (cancelled) return;

      const hydrated = buildDefaultAvailability();
      const booked = new Set<string>();
      for (const row of blocks ?? []) {
        if (row.status === "booked") {
          booked.add(row.date);
          // Bookings never change in the wizard — keep value map in a safe state
          hydrated.set(row.date, "blocked");
        } else if (row.status === "blocked") {
          hydrated.set(row.date, "blocked");
        } else if (row.status === "available") {
          hydrated.set(row.date, "available");
        }
      }
      availabilityBaselineRef.current = new Map(hydrated);
      setAvailability(hydrated);
      setBookedDates(booked);

      // Hydrate per-day price overrides for the same window
      const { data: overrides } = await overridesQuery;

      if (cancelled) return;

      const hydratedOverrides = new Map<string, number>();
      for (const row of overrides ?? []) {
        hydratedOverrides.set(row.date, Number(row.price));
      }
      priceOverridesBaselineRef.current = new Map(hydratedOverrides);
      setPriceOverrides(hydratedOverrides);

      setHydrating(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [editId, user, supabase]);

  useEffect(() => {
    if (isEditMode || !user) return;
    let cancelled = false;

    (async () => {
      const [
        { data: profile, error: profileError },
        { data: rows, error: rowsError },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("user_subscriptions")
          .select("status, starts_at, expires_at")
          .eq("user_id", user.id)
          .in("status", ["active", "pending_approval"]),
      ]);
      if (cancelled) return;
      // Either read failing leaves the gate unknown, which never blocks.
      if (profileError || rowsError) return;
      if (profile?.role === "admin") {
        setPosting({ gate: "allowed", startsAt: null });
        return;
      }
      const state = deriveMembershipState(rows ?? [], Date.now());
      setPosting({
        gate: rentalPostingGate(state),
        startsAt: state.upcoming?.startsAt ?? null,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [isEditMode, user, supabase]);

  // Meals-in-price applies only to hotels; drop any stale value otherwise.
  useEffect(() => {
    if (propertyType !== "hotel") setMealsIncluded(null);
  }, [propertyType]);

  function toggleAmenity(key: string) {
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key],
    );
  }

  function toggleLang(key: string) {
    setHostingLangs((prev) =>
      prev.includes(key) ? prev.filter((l) => l !== key) : [...prev, key],
    );
  }

  // The entered price becomes the listing's price (price_per_night: cards,
  // search, the detail page and booking totals use it) and every day's price:
  // per-day prices are dropped. New listings only: an edit's price waits for
  // review (C14) while dropped day prices would go live at once.
  function applyFastFill(price: number) {
    setPricePerNight(String(price));
    setPriceOverrides(new Map());
    setFastFillOpen(false);
  }

  // Recomputed every render: cheap, and the red room clears as it is fixed.
  const roomsCheck = isHotel ? checkHotelRoomDrafts(hotelRooms) : null;
  const roomsSummary = roomsCheck?.ok
    ? hotelRoomsSummary(roomsCheck.rooms)
    : null;

  function roomsMessage(check: HotelRoomsCheck & { ok: false }): string {
    if (check.index === null) return t("hotel.roomsRequired");
    return t("hotel.roomInvalid", {
      n: check.index + 1,
      field: t(`hotel.fields.${check.problem}`),
    });
  }

  // Ordered presence failures for the current step, mirroring the per-step
  // required conditions and handleSubmit's message keys.
  function validateStep(s: number): { key: string; message: string }[] {
    const errs: { key: string; message: string }[] = [];
    if (s === 0) {
      if (postingBlocked)
        errs.push({ key: "membership", message: t("membershipGate.error") });
      if (!location)
        errs.push({ key: "location", message: t("invalidLocation") });
      if (cadastralTaken)
        errs.push({
          key: "cadastralCode",
          message: tShared("cadastralAlreadyUsed"),
        });
    } else if (s === 1) {
      if (!title.trim())
        errs.push({ key: "title", message: t("invalidTitle") });
    } else if (s === 2) {
      if (roomsCheck) {
        if (!roomsCheck.ok)
          errs.push({ key: "hotelRooms", message: roomsMessage(roomsCheck) });
      } else {
        const areaNum = Number(areaSqm);
        if (!areaSqm.trim() || !Number.isFinite(areaNum) || areaNum <= 0) {
          errs.push({ key: "area", message: t("areaRequired") });
        }
      }
      if (smokingAllowed === null || petsAllowed === null) {
        errs.push({ key: "houseRules", message: t("selectHouseRules") });
      } else if (propertyType === "hotel" && mealsIncluded === null) {
        errs.push({ key: "houseRules", message: t("specifyMeals") });
      }
    } else if (s === 3) {
      const priceNum = isHotel
        ? (roomsSummary?.minPrice ?? 0)
        : Number(pricePerNight);
      if (!Number.isFinite(priceNum) || priceNum <= 0) {
        errs.push({
          key: "pricePerNight",
          message: isHotel ? t("hotel.fromPriceMissing") : t("invalidPrice"),
        });
      }
    } else if (s === 4) {
      if (!isValidContactPhone(phone))
        errs.push({
          key: "phone",
          message: phone ? tShared("invalidContactPhone") : t("phoneRequired"),
        });
      if (photos.length === 0)
        errs.push({ key: "photos", message: t("photosRequired") });
    }
    return errs;
  }

  async function handleSubmit() {
    if (!user) return;
    if (submittingRef.current) return;
    submittingRef.current = true;

    setLoading(true);
    setError(null);

    try {
      const titleTrimmed = title.trim();
      const locationTrimmed = location.trim();
      if (!titleTrimmed) throw new Error(t("invalidTitle"));
      if (!locationTrimmed) throw new Error(t("invalidLocation"));

      let hotel: {
        rooms: Extract<HotelRoomsCheck, { ok: true }>["rooms"];
        summary: NonNullable<ReturnType<typeof hotelRoomsSummary>>;
      } | null = null;
      if (roomsCheck) {
        if (!roomsCheck.ok) throw new Error(roomsMessage(roomsCheck));
        hotel = {
          rooms: roomsCheck.rooms,
          summary: hotelRoomsSummary(roomsCheck.rooms)!,
        };
      }

      // A hotel's price is its cheapest room (the card's "from" price).
      const priceNum = hotel ? hotel.summary.minPrice : Number(pricePerNight);
      if (!Number.isFinite(priceNum) || priceNum <= 0 || priceNum > 100000) {
        throw new Error(t("invalidPrice"));
      }

      if (smokingAllowed === null || petsAllowed === null) {
        throw new Error(t("selectHouseRules"));
      }

      if (propertyType === "hotel" && mealsIncluded === null) {
        throw new Error(t("specifyMeals"));
      }

      if (!isValidContactPhone(phone)) {
        throw new Error(
          phone ? tShared("invalidContactPhone") : t("phoneRequired"),
        );
      }

      const areaNum = Number(areaSqm);
      const areaValid =
        areaSqm.trim() !== "" && Number.isFinite(areaNum) && areaNum > 0;
      // A hotel has per-room areas instead; a stored total is kept as is.
      if (!hotel && !areaValid) {
        throw new Error(t("areaRequired"));
      }

      if (photos.length === 0) {
        throw new Error(t("photosRequired"));
      }

      const parseOptionalPositive = (v: string): number | null => {
        if (!v) return null;
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0) throw new Error(t("invalidValue"));
        return n;
      };

      const roomsNum = parseOptionalPositive(rooms);
      const bathroomsNum = parseOptionalPositive(bathrooms);
      const capacityNum = parseOptionalPositive(capacity);
      const minBookingNum = Number(minBookingDays) || 1;

      const payload = {
        type: propertyType,
        title: titleTrimmed,
        description: description.trim() || null,
        location: locationTrimmed,
        location_lat: exactLocation?.lat ?? null,
        location_lng: exactLocation?.lng ?? null,
        cadastral_code: cadastralCode.trim() || null,
        area_sqm: areaValid ? areaNum : null,
        rooms: hotel ? hotel.summary.totalRooms : roomsNum,
        bathrooms: bathroomsNum,
        capacity: hotel ? hotel.summary.totalGuests : capacityNum,
        photos,
        amenities: selectedAmenities,
        house_rules: {
          hosting_langs: hostingLangs,
          smoking: smokingAllowed,
          pets: petsAllowed,
          ...(propertyType === "hotel" && { meals_included: mealsIncluded }),
        },
        price_per_night: priceNum,
        min_booking_days: minBookingNum,
        phone: phone ? toStoredPhone(phone) : null,
        whatsapp: whatsapp ? toStoredPhone(whatsapp) : null,
        ...(hotel && { hotel_stars: hotelStars, hotel_rooms: hotel.rooms }),
        ...(!hotel &&
          loadedTypeRef.current === "hotel" && {
            hotel_stars: null,
            hotel_rooms: [],
          }),
      };

      let propertyId: string;
      if (editId) {
        // The review submit is deferred to AFTER the non-gated writes below.
        // submitContentChange can throw (most often because a change for this
        // listing is already awaiting review), and the calendar_blocks /
        // price_overrides writes are NOT review-gated — running them first keeps a
        // failed review submit from silently discarding the renter's availability
        // and per-day price edits. cadastral_code_public is not review-gated
        // either: the owner's own choice, written directly as the sale form does.
        const { error: visibilityError } = await supabase
          .from("properties")
          .update({ cadastral_code_public: cadastralCodePublic })
          .eq("id", editId);
        if (visibilityError) throw visibilityError;
        propertyId = editId;
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from("properties")
          .insert({
            ...payload,
            owner_id: user.id,
            cadastral_code_public: cadastralCodePublic,
            status: "pending" as Enums<"listing_status">,
            is_for_sale: false,
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        if (!inserted) throw new Error(t("submitError"));
        propertyId = inserted.id;
      }

      // Persist the availability declaration. In edit mode we only write the
      // days the renter actually changed — leaves any booked rows / manual_price
      // overrides untouched on dates they didn't touch.
      const baseline = availabilityBaselineRef.current;
      const rowsToUpsert = Array.from(availability.entries())
        .filter(([date, status]) => {
          if (bookedDates.has(date)) return false; // never overwrite bookings
          if (!editId) return true;
          return baseline.get(date) !== status;
        })
        .map(([date, status]) => ({
          property_id: propertyId,
          date,
          status,
          booking_id: null,
        }));

      if (rowsToUpsert.length > 0) {
        const { error: availabilityError } = await supabase
          .from("calendar_blocks")
          .upsert(rowsToUpsert, { onConflict: "property_id,date" });

        if (availabilityError) {
          throw new Error(t("availabilitySaveError"));
        }
      }

      // Persist per-day price overrides. On create we write every override;
      // on edit we write only new/changed days and delete cleared ones, so
      // booked days and untouched dates keep their existing prices.
      const overrideBaseline = priceOverridesBaselineRef.current;
      const overrideRowsToUpsert = Array.from(priceOverrides.entries())
        .filter(([date, price]) => {
          if (bookedDates.has(date)) return false;
          if (!editId) return true;
          const prev = overrideBaseline.get(date);
          return prev === undefined || prev !== price;
        })
        .map(([date, price]) => ({ property_id: propertyId, date, price }));

      const overrideDatesToDelete = editId
        ? Array.from(overrideBaseline.keys()).filter(
            (date) => !priceOverrides.has(date) && !bookedDates.has(date),
          )
        : [];

      if (overrideRowsToUpsert.length > 0) {
        const { error: overrideError } = await supabase
          .from("price_overrides")
          .upsert(overrideRowsToUpsert, { onConflict: "property_id,date" });

        if (overrideError) {
          throw new Error(t("priceSaveError"));
        }
      }

      if (overrideDatesToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from("price_overrides")
          .delete()
          .eq("property_id", propertyId)
          .in("date", overrideDatesToDelete);

        if (deleteError) {
          throw new Error(t("priceUpdateError"));
        }
      }

      if (editId) {
        await submitContentChange("property", editId, payload);
      }

      router.push(
        editId
          ? "/dashboard/renter"
          : ownershipVerificationUrl("property", propertyId, {
              created: true,
              next: "/dashboard/renter",
            }),
      );
    } catch (err) {
      if (isRentalMembershipRequiredError(err)) {
        setStep(0);
        setPosting({ gate: "missing", startsAt: null });
        setError(t("membershipGate.error"));
        pendingScrollRef.current = "membership";
      } else if (isCadastralDuplicateError(err)) {
        setStep(0);
        setInvalidFields(new Set(["cadastralCode"]));
        setError(tShared("cadastralAlreadyUsed"));
        pendingScrollRef.current = "cadastralCode";
      } else {
        setError(
          isContentChangeError(err)
            ? tShared(contentChangeErrorKey(err))
            : formatSupabaseError(err, t("submitError")),
        );
      }
      submittingRef.current = false;
      setLoading(false);
    }
  }

  const currentStepNumber = step + 1;
  const totalSteps = STEP_TITLE_KEYS.length;
  const isFinalStep = step === totalSteps - 1;
  const stepTitle = t(`steps.${STEP_TITLE_KEYS[step]}`);

  return (
    <WizardShell
      mobileDensity="compact"
      title={stepTitle}
      stepTitle={stepTitle}
      accent="blue"
      currentStep={currentStepNumber}
      totalSteps={totalSteps}
      onSubmit={(e) => {
        e.preventDefault();
        const errs = validateStep(step);
        if (errs.length) {
          setInvalidFields(new Set(errs.map((e) => e.key)));
          setError(errs[0].message);
          scrollToField(errs[0].key);
          return;
        }
        setInvalidFields(new Set());
        setError(null);
        if (isFinalStep) {
          handleSubmit();
        } else {
          // A new listing's first arrival at the price step (2 → 3) asks
          // for the price; hotels take theirs from the rooms.
          if (
            step === 2 &&
            !isEditMode &&
            !isHotel &&
            !fastFillAskedRef.current
          ) {
            fastFillAskedRef.current = true;
            setFastFillOpen(true);
          }
          setStep((s) => Math.min(totalSteps - 1, s + 1));
        }
      }}
      footer={
        <WizardFooter
          accent="blue"
          showBack={step > 0}
          onBack={() => setStep((s) => Math.max(0, s - 1))}
          submitDisabled={loading}
          loading={loading}
          finalStep={isFinalStep}
          submitLabel={
            isFinalStep
              ? isEditMode
                ? tShared("contentChange.submitForReview")
                : t("publish")
              : t("continue")
          }
          error={error}
        />
      }
    >
      {hydrating ? (
        <div className="flex min-h-[320px] items-center justify-center">
          <SkierLoader variant="inline" />
        </div>
      ) : (
        <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            const key = pendingScrollRef.current;
            if (!key) return;
            pendingScrollRef.current = null;
            // Called just before React renders the entering step; a task
            // later it is committed, and the helper then waits one frame.
            window.setTimeout(() => scrollToFirstInvalid([key]), 0);
          }}
        >
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22 }}
          >
            {step === 0 && (
              <WizardSection>
                {postingBlocked && posting && (
                  <div
                    data-field="membership"
                    data-testid="rental-membership-gate"
                    className="scroll-mt-24 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[#92400E]"
                  >
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      {t("membershipGate.title")}
                    </p>
                    <p className="mt-1 text-[13px] font-medium leading-5">
                      {posting.gate === "upcoming"
                        ? t("membershipGate.upcoming", {
                            date: formatDate(posting.startsAt, locale),
                          })
                        : posting.gate === "pending"
                          ? t("membershipGate.pending")
                          : t("membershipGate.missing")}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href="/dashboard/renter"
                        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#2563EB] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#1E40AF]"
                      >
                        {posting.gate === "missing"
                          ? t("membershipGate.ctaBuy")
                          : t("membershipGate.ctaStatus")}
                      </Link>
                      <Link
                        href="/pricing"
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-bold text-[#0F172A] transition-colors hover:border-[#93C5FD]"
                      >
                        {t("membershipGate.pricing")}
                      </Link>
                    </div>
                  </div>
                )}
                <Field label={t("propertyType")} required>
                  <StyledSelect
                    value={propertyType}
                    onValueChange={setPropertyType}
                    options={propertyTypeOptions.map((value) => ({
                      value,
                      label: tOpts(`propertyTypes.${value}`),
                    }))}
                    accent="blue"
                  />
                </Field>

                <Field
                  label={t("location")}
                  required
                  fieldKey="location"
                  error={invalidFields.has("location")}
                >
                  <StyledSelect
                    value={location}
                    onValueChange={setLocation}
                    options={zones.map((zone) => ({
                      value: zone.name_ka,
                      label: zone.name_ka,
                    }))}
                    placeholder={t("selectLocation")}
                    accent="blue"
                  />
                </Field>

                <Field
                  label={t("cadastralCode")}
                  fieldKey="cadastralCode"
                  error={cadastralTaken}
                  helper={t("cadastralDigitsHint")}
                >
                  <input
                    type="text"
                    inputMode="decimal"
                    value={cadastralCode}
                    onChange={(e) =>
                      setCadastralCode(sanitizeCadastralCode(e.target.value))
                    }
                    placeholder="XX.XX.XX.XXX.XXX"
                    className={inputClass}
                  />
                  {cadastralTaken && (
                    <p className="text-xs font-bold text-[#EF4444]">
                      {tShared("cadastralAlreadyUsed")}
                    </p>
                  )}
                  {cadastralCode.trim().length > 0 && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                      <div>
                        <p className="text-[13px] font-bold text-[#334155]">
                          {t("cadastralCodePublicLabel")}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {t("cadastralCodePublicHelper")}
                        </p>
                      </div>
                      <Switch
                        checked={cadastralCodePublic}
                        onCheckedChange={setCadastralCodePublic}
                        aria-label={t("cadastralCodePublicLabel")}
                      />
                    </div>
                  )}
                </Field>

                <Field label={t("description")}>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t("descriptionPlaceholder")}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 text-sm outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-[#DBEAFE]"
                  />
                </Field>
              </WizardSection>
            )}

            {step === 1 && (
              <WizardSection>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-5">
                    <Field
                      label={t("title")}
                      required
                      fieldKey="title"
                      error={invalidFields.has("title")}
                      helper={t("titleMaxHelper", { max: TITLE_MAX })}
                    >
                      <input
                        type="text"
                        value={title}
                        onChange={(e) =>
                          setTitle(e.target.value.slice(0, TITLE_MAX))
                        }
                        placeholder={t("titlePlaceholder")}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                  <div className="space-y-5">
                    <Field label={t("exactLocation")}>
                      <ExactLocationPicker
                        value={exactLocation}
                        onChange={setExactLocation}
                      />
                    </Field>
                  </div>
                </div>
              </WizardSection>
            )}

            {step === 2 && (
              <WizardSection title={t("steps.amenitiesDetails")}>
                {isHotel ? (
                  <div className="space-y-5">
                    <HotelStarsField
                      value={hotelStars}
                      onChange={setHotelStars}
                    />
                    <HotelRoomsEditor
                      rooms={hotelRooms}
                      onChange={setHotelRooms}
                      keepUrls={savedPhotos}
                      error={invalidFields.has("hotelRooms")}
                      invalidIndex={
                        invalidFields.has("hotelRooms") &&
                        roomsCheck &&
                        !roomsCheck.ok
                          ? roomsCheck.index
                          : null
                      }
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                    <Field label={t("rooms")}>
                      <NumberField
                        value={rooms}
                        onChange={setRooms}
                        min={0}
                        max={50}
                        integer
                        stepper
                        accent="blue"
                        placeholder={t("egValue", { value: 2 })}
                      />
                    </Field>
                    <Field label={t("capacity")}>
                      <NumberField
                        value={capacity}
                        onChange={setCapacity}
                        min={1}
                        max={50}
                        integer
                        stepper
                        accent="blue"
                        placeholder={t("egValue", { value: 4 })}
                      />
                    </Field>
                    <Field
                      label={t("area")}
                      required
                      fieldKey="area"
                      error={invalidFields.has("area")}
                    >
                      <NumberField
                        value={areaSqm}
                        onChange={setAreaSqm}
                        min={0}
                        max={10000}
                        decimals={1}
                        accent="blue"
                        placeholder={t("egValue", { value: 55 })}
                      />
                    </Field>
                  </div>
                )}

                <div className="space-y-4 pt-2">
                  {!isHotel && (
                    <Field label={t("bathroom")}>
                      <NumberField
                        value={bathrooms}
                        onChange={setBathrooms}
                        min={0}
                        max={50}
                        integer
                        stepper
                        accent="blue"
                        placeholder={t("egValue", { value: 1 })}
                      />
                    </Field>
                  )}

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {AMENITY_GROUPS.map((group) => (
                      <div key={group.key} className="space-y-3">
                        <label className="text-[13px] font-bold text-[#334155]">
                          {tOpts(`amenityGroupLabels.${group.key}`)}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {group.options.map((opt) => {
                            const active = selectedAmenities.includes(opt.key);
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => toggleAmenity(opt.key)}
                                className={`h-9 rounded-[10px] border px-3 text-sm transition-colors ${
                                  active
                                    ? "border-[#2563EB] bg-[#2563EB] font-semibold text-white"
                                    : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
                                }`}
                              >
                                {tOpts(`amenities.${opt.key}`)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  data-field="houseRules"
                  className="space-y-4 pt-2 scroll-mt-24"
                >
                  <label
                    className={cn(
                      "text-[13px] font-bold",
                      invalidFields.has("houseRules")
                        ? "text-[#EF4444]"
                        : "text-[#334155]",
                    )}
                  >
                    {t("houseRules")}
                    <span className="ml-0.5 text-[#EF4444]">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <HouseRuleField
                      icon={<CigaretteOff className="h-5 w-5 text-[#EF4444]" />}
                      label={t("smokingAllowed")}
                      value={smokingAllowed}
                      onChange={setSmokingAllowed}
                      trueLabel={t("allowed")}
                      falseLabel={t("forbidden")}
                    />
                    <HouseRuleField
                      icon={<PawPrint className="h-5 w-5 text-[#16A34A]" />}
                      label={t("petsAllowed")}
                      value={petsAllowed}
                      onChange={setPetsAllowed}
                      trueLabel={t("allowed")}
                      falseLabel={t("forbidden")}
                    />
                    {isHotel && (
                      <HouseRuleField
                        icon={
                          <UtensilsCrossed className="h-5 w-5 text-[#F59E0B]" />
                        }
                        label={t("mealsIncludedQuestion")}
                        value={mealsIncluded}
                        onChange={setMealsIncluded}
                        trueLabel={t("included")}
                        falseLabel={t("notIncluded")}
                      />
                    )}
                  </div>
                </div>
              </WizardSection>
            )}

            {step === 3 && (
              <WizardSection>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {isHotel ? (
                    <Field
                      label={t("pricePerNight")}
                      fieldKey="pricePerNight"
                      error={invalidFields.has("pricePerNight")}
                      helper={t("hotel.fromPriceHelper")}
                    >
                      <div
                        data-testid="hotel-from-price"
                        className="flex h-[48px] items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm font-bold text-[#0F172A]"
                      >
                        {roomsSummary
                          ? t("hotel.fromPrice", {
                              price: roomsSummary.minPrice,
                            })
                          : t("hotel.fromPriceMissing")}
                      </div>
                    </Field>
                  ) : (
                    <Field
                      label={t("pricePerNight")}
                      required
                      fieldKey="pricePerNight"
                      error={invalidFields.has("pricePerNight")}
                    >
                      <NumberField
                        value={pricePerNight}
                        onChange={setPricePerNight}
                        min={1}
                        max={100000}
                        integer
                        accent="blue"
                        suffix="₾"
                        placeholder={t("pricePlaceholder")}
                      />
                    </Field>
                  )}

                  <Field label={t("minBookingDays")}>
                    <StyledSelect
                      value={minBookingDays}
                      onValueChange={setMinBookingDays}
                      options={["1", "2", "3", "4", "5"].map((v) => ({
                        value: v,
                        label:
                          v === "5"
                            ? t("days5plus")
                            : t("daysCount", { count: Number(v) }),
                      }))}
                      placeholder={t("selectQuantity")}
                      accent="blue"
                    />
                  </Field>
                </div>

                <AvailabilityWizardStep
                  value={availability}
                  onChange={setAvailability}
                  bookedDates={bookedDates}
                  basePrice={
                    isHotel
                      ? (roomsSummary?.minPrice ?? 0)
                      : Number(pricePerNight) || 0
                  }
                  priceOverrides={priceOverrides}
                  onPriceOverridesChange={setPriceOverrides}
                  onFastFill={
                    isHotel || isEditMode
                      ? undefined
                      : () => setFastFillOpen(true)
                  }
                />
              </WizardSection>
            )}

            {step === 4 && (
              <WizardSection>
                <div className="space-y-2">
                  <label className="text-[13px] font-bold text-[#334155]">
                    {t("hostingLanguage")}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {HOSTING_LANGS.map((lang) => {
                      const active = hostingLangs.includes(lang.key);
                      return (
                        <button
                          key={lang.key}
                          type="button"
                          onClick={() => toggleLang(lang.key)}
                          className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-sm transition-colors ${
                            active
                              ? "border-[#2563EB] bg-[#EFF6FF] text-[#0F172A]"
                              : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
                          }`}
                        >
                          <span
                            className={`flex size-4 items-center justify-center rounded-[4px] border ${
                              active
                                ? "border-[#2563EB] bg-[#2563EB]"
                                : "border-[#CBD5E1] bg-white"
                            }`}
                          >
                            {active && (
                              <svg
                                width="10"
                                height="10"
                                viewBox="0 0 10 10"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M1.5 5L4 7.5L8.5 3"
                                  stroke="white"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </span>
                          {tOpts(`hostingLangs.${lang.key}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <label className="text-[13px] font-bold text-[#334155]">
                    {t("contactInfo")}
                  </label>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field
                      label={t("phoneNumber")}
                      required
                      fieldKey="phone"
                      error={invalidFields.has("phone")}
                    >
                      <PhoneInput
                        value={phone}
                        onChange={setPhone}
                        allowLandline
                        error={
                          phone && !isValidContactPhone(phone)
                            ? tShared("invalidContactPhone")
                            : invalidFields.has("phone")
                              ? t("phoneRequired")
                              : null
                        }
                      />
                    </Field>
                    <Field
                      label={t("whatsappNumber")}
                      helper={t("optionalHelper")}
                    >
                      <PhoneInput
                        value={whatsapp}
                        onChange={setWhatsapp}
                        error={
                          whatsapp && !isValidPhone(whatsapp)
                            ? tShared("invalidPhone")
                            : null
                        }
                      />
                    </Field>
                  </div>
                </div>

                <div data-field="photos" className="space-y-2 scroll-mt-24">
                  <div className="flex items-center justify-between">
                    <label
                      className={cn(
                        "text-[13px] font-bold",
                        invalidFields.has("photos")
                          ? "text-[#EF4444]"
                          : "text-[#334155]",
                      )}
                    >
                      {t("photos")}
                      <span className="ml-0.5 text-[#EF4444]">*</span>
                    </label>
                    <span className="text-xs font-medium text-[#EF4444]">
                      {t("landscapeWarning")}
                    </span>
                  </div>
                  <PhotoUploader
                    photos={photos}
                    onPhotosChange={setPhotos}
                    keepUrls={savedPhotos}
                    maxPhotos={10}
                  />
                </div>
              </WizardSection>
            )}
          </motion.div>
        </AnimatePresence>
      )}
      <FastFillPriceDialog
        isOpen={fastFillOpen}
        onClose={() => setFastFillOpen(false)}
        initialPrice={pricePerNight}
        replacedDays={priceOverrides.size}
        onApply={applyFastFill}
      />
    </WizardShell>
  );
}

const inputClass =
  "h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-[#DBEAFE]";

function Field({
  label,
  required,
  helper,
  fieldKey,
  error,
  labelOnlyError,
  children,
}: {
  label: string;
  required?: boolean;
  helper?: string;
  fieldKey?: string;
  error?: boolean;
  /** Only redden the label (for controls whose own buttons shouldn't turn red). */
  labelOnlyError?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      data-field={fieldKey}
      className={cn(
        "space-y-2 scroll-mt-24",
        error &&
          !labelOnlyError &&
          "[&_input]:border-[#EF4444] [&_textarea]:border-[#EF4444] [&_button]:border-[#EF4444] [&_input]:ring-2 [&_input]:ring-[#FEE2E2] [&_textarea]:ring-2 [&_textarea]:ring-[#FEE2E2]",
      )}
    >
      <label
        className={cn(
          "text-[13px] font-bold",
          error ? "text-[#EF4444]" : "text-[#334155]",
        )}
      >
        {label}
        {required && <span className="ml-0.5 text-[#EF4444]">*</span>}
      </label>
      {children}
      {helper && (
        <p className="text-right text-xs font-medium text-[#94A3B8]">
          {helper}
        </p>
      )}
    </div>
  );
}

function HotelStarsField({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const t = useTranslations("CreateRental.hotel");
  return (
    <div className="space-y-2">
      <span
        id="hotel-stars-label"
        className="block text-[13px] font-bold text-[#334155]"
      >
        {t("stars")}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="hotel-stars-label"
        className="flex flex-wrap items-center gap-2"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={t("starsAria", { count: n })}
            onClick={() => onChange(n)}
            className="flex size-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white transition-colors hover:border-[#FACC15]"
          >
            <Star
              className={cn(
                "size-5",
                value !== null && n <= value
                  ? "fill-[#EAB308] text-[#EAB308]"
                  : "text-[#CBD5E1]",
              )}
            />
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          onClick={() => onChange(null)}
          className={cn(
            "h-11 rounded-xl border px-3 text-sm font-semibold transition-colors",
            value === null
              ? "border-[#2563EB] bg-[#2563EB] text-white"
              : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]",
          )}
        >
          {t("starsNone")}
        </button>
      </div>
    </div>
  );
}

function HouseRuleField({
  icon,
  label,
  value,
  onChange,
  trueLabel,
  falseLabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
  trueLabel: string;
  falseLabel: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
        {icon}
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          {label}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange(true)}
            className={`h-8 min-h-11 rounded-[10px] border px-3 text-xs font-semibold transition-colors lg:min-h-0 ${
              value === true
                ? "border-[#16A34A] bg-[#16A34A] text-white"
                : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
            }`}
          >
            {trueLabel}
          </button>
          <button
            type="button"
            onClick={() => onChange(false)}
            className={`h-8 min-h-11 rounded-[10px] border px-3 text-xs font-semibold transition-colors lg:min-h-0 ${
              value === false
                ? "border-[#EF4444] bg-[#EF4444] text-white"
                : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
            }`}
          >
            {falseLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
