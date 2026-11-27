export const RENT_PRICE_MIN = 0;
export const RENT_PRICE_MAX = 1000;

// Every property_type a `types=` search param may carry (C13). Anything else is
// dropped on parse: the search query casts the list to the enum (22P02).
export const SEARCH_TYPE_VALUES = [
  "flat",
  "apartment",
  "hotel",
  "cottage",
  "villa",
  "house",
  "studio",
  "land",
] as const;

export interface RentAdvancedFilters {
  priceMin: number;
  priceMax: number;
  bedrooms: number | null;
  bathrooms: number | null;
  capacity: number | null;
  types: string[];
  amenities: string[];
  verifiedOnly: boolean;
}

export const DEFAULT_RENT_FILTERS: RentAdvancedFilters = {
  priceMin: RENT_PRICE_MIN,
  priceMax: RENT_PRICE_MAX,
  bedrooms: null,
  bathrooms: null,
  capacity: null,
  types: [],
  amenities: [],
  verifiedOnly: false,
};

export interface RentSearchValues {
  location: string;
  checkIn: string;
  checkOut: string;
  guests: number | "";
  keyword: string;
  advancedFilters: RentAdvancedFilters;
}

interface SearchParamReader {
  get(name: string): string | null;
}

// A listing that never stated its rooms, bathrooms or guests counts as one: it
// still shows when the visitor asks for 1 and is left out from 2 up. Returns the
// PostgREST or() filter, or null when a plain gte is right.
export function blankCountsAsOne(
  column: string,
  wanted: number,
): string | null {
  return wanted <= 1 ? `${column}.gte.${wanted},${column}.is.null` : null;
}

function isDay(value: string | undefined): value is string {
  if (!value) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

// A day a stay can be asked about: this century, so that the nights after it are
// still dates the database reads ("9999-12-31" is a day, its next one is not).
export function isStayDay(value: string | undefined): value is string {
  return isDay(value) && value >= "2000" && value < "2100";
}

// A search reads every booked row in its range, so the range is bounded: a
// whole winter season fits, a century-long URL does not.
export const MAX_SEARCH_NIGHTS = 180;

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// The nights a dated search asks about, [from, to). A lone check-in is one night.
export function stayNights(
  checkIn: string | undefined,
  checkOut: string | undefined,
): { from: string; to: string } | null {
  if (!isStayDay(checkIn)) return null;
  if (!isDay(checkOut) || checkOut <= checkIn) {
    return { from: checkIn, to: addDays(checkIn, 1) };
  }
  const last = addDays(checkIn, MAX_SEARCH_NIGHTS);
  return { from: checkIn, to: checkOut < last ? checkOut : last };
}

function finiteNumber(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeRentFilters(
  filters?: Partial<RentAdvancedFilters> | null,
): RentAdvancedFilters {
  const priceMin = Math.max(
    RENT_PRICE_MIN,
    Math.min(filters?.priceMin ?? RENT_PRICE_MIN, RENT_PRICE_MAX - 1),
  );
  const priceMax = Math.min(
    RENT_PRICE_MAX,
    Math.max(filters?.priceMax ?? RENT_PRICE_MAX, priceMin + 1),
  );

  return {
    priceMin,
    priceMax,
    bedrooms: filters?.bedrooms ?? null,
    bathrooms: filters?.bathrooms ?? null,
    capacity: filters?.capacity ?? null,
    types: [...(filters?.types ?? [])],
    amenities: [...(filters?.amenities ?? [])],
    verifiedOnly: filters?.verifiedOnly ?? false,
  };
}

export function buildRentSearchParams(
  values: RentSearchValues,
  mode: "rent" | "sale" = "rent",
): URLSearchParams {
  const params = new URLSearchParams();
  const filters = normalizeRentFilters(values.advancedFilters);

  if (values.location) params.set("location", values.location);
  if (values.checkIn) params.set("check_in", values.checkIn);
  if (values.checkOut) params.set("check_out", values.checkOut);
  if (values.guests) params.set("guests", String(values.guests));
  if (values.keyword) params.set("q", values.keyword);
  params.set("mode", mode);
  if (filters.priceMin > RENT_PRICE_MIN) {
    params.set("price_min", String(filters.priceMin));
  }
  if (filters.priceMax < RENT_PRICE_MAX) {
    params.set("price_max", String(filters.priceMax));
  }
  if (filters.bedrooms !== null) {
    params.set("rooms", String(filters.bedrooms));
  }
  if (filters.bathrooms !== null) {
    params.set("bathrooms", String(filters.bathrooms));
  }
  if (filters.types.length > 0) params.set("types", filters.types.join(","));
  if (filters.amenities.length > 0) {
    params.set("amenities", filters.amenities.join(","));
  }
  if (filters.verifiedOnly) params.set("verified_only", "true");

  return params;
}

export function parseRentSearchParams(params: SearchParamReader): {
  values: RentSearchValues;
  mode: "rent" | "sale";
} {
  const priceMin = finiteNumber(params.get("price_min"));
  const priceMax = finiteNumber(params.get("price_max"));
  const guests = finiteNumber(params.get("guests"));
  const rooms = finiteNumber(params.get("rooms"));
  const bathrooms = finiteNumber(params.get("bathrooms"));
  const types = (params.get("types") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => (SEARCH_TYPE_VALUES as readonly string[]).includes(item));
  const amenities = (params.get("amenities") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    mode: params.get("mode") === "sale" ? "sale" : "rent",
    values: {
      location: params.get("location") ?? "",
      checkIn: params.get("check_in") ?? "",
      checkOut: params.get("check_out") ?? "",
      guests: guests === null ? "" : guests,
      keyword: params.get("q") ?? "",
      advancedFilters: normalizeRentFilters({
        priceMin: priceMin ?? RENT_PRICE_MIN,
        priceMax: priceMax ?? RENT_PRICE_MAX,
        bedrooms: rooms,
        bathrooms,
        capacity: guests,
        types,
        amenities,
        verifiedOnly:
          params.get("verified_only") === "true" ||
          params.get("verified_only") === "1",
      }),
    },
  };
}
