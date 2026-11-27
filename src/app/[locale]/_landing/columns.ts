import type { Tables } from "@/lib/types/database";
import { localizeBlogPost } from "@/lib/blog/translations";

// The public_* columns the landing's client components read: LandingPage.tsx
// (card mappers, map pins, service sort, describeSalary, blog items) and
// SaleLandingBody.tsx (toSaleCard, readPaymentOptions, map pins). The page used
// to select("*"), which serialized every view column — descriptions, JSON
// blobs, full blog bodies, every photo URL — into the inline RSC payload of the
// site's most-visited page and of every "/" prefetch.
//
// The strings stay plain literals so supabase-js infers the row types from
// them, and the Pick types are what the client components accept: forgetting a
// column the code reads is a compile error. tsc cannot catch a column the VIEW
// lacks (the override layer types views as their base table), so every name
// here must exist in public_properties / public_services / blog_posts.
export const LANDING_RENTAL_COLUMNS =
  "id, title, location, photos, price_per_night, sale_price, is_for_sale, capacity, rooms, is_vip, is_super_vip, discount_percent, discount_expires_at, created_at, distance_to_slope_m, location_lat, location_lng, ownership_verified";
export const LANDING_HOTEL_COLUMNS =
  "id, title, location, photos, price_per_night, sale_price, is_for_sale, capacity, rooms, is_vip, is_super_vip, discount_percent, discount_expires_at, created_at, distance_to_slope_m, location_lat, location_lng, hotel_stars, is_b2b_partner, room_type, ownership_verified";
export const LANDING_SALE_COLUMNS =
  "id, title, location, photos, price_per_night, sale_price, sale_price_gel, sale_price_currency, is_for_sale, capacity, rooms, is_vip, is_super_vip, discount_percent, discount_expires_at, created_at, distance_to_slope_m, location_lat, location_lng, type, area_sqm, construction_status, construction_progress_percent, house_rules, ownership_verified, roi_percent";
export const LANDING_SERVICE_COLUMNS =
  "id, title, category, location, photos, price, price_unit, discount_percent, discount_expires_at, best_active_menu_item_discount_percent, created_at, is_vip, is_super_vip, schedule, operating_hours, has_whatsapp, vehicle_capacity, transport_type, vehicle_make, route, routes, salary_type, salary_min, salary_max, salary_daily, salary_range, ownership_verified";
// The vacancy row shows /employment's card, so its rows also carry what that
// card reads (position, description, schedules). Only the employment query
// uses this list: descriptions stay out of LANDING_SERVICE_COLUMNS.
export const LANDING_EMPLOYMENT_COLUMNS =
  "id, title, category, location, photos, price, price_unit, discount_percent, discount_expires_at, best_active_menu_item_discount_percent, created_at, is_vip, is_super_vip, schedule, operating_hours, has_whatsapp, vehicle_capacity, transport_type, vehicle_make, route, routes, salary_type, salary_min, salary_max, salary_daily, salary_range, ownership_verified, position, description, work_schedule, employment_schedule, employment_type";
// The texts of every language (C60) are read so the server can pick the
// visitor's; toLandingBlogPost drops them (and the bodies) before the client.
export const LANDING_BLOG_COLUMNS =
  "id, slug, title, excerpt, content, title_en, excerpt_en, content_en, title_ru, excerpt_ru, content_ru, image_url, published_at, created_at";

type PropertyRow = Tables<"public_properties">;

export type LandingProperty = Pick<
  PropertyRow,
  | "id"
  | "title"
  | "location"
  | "photos"
  | "price_per_night"
  | "sale_price"
  | "is_for_sale"
  | "capacity"
  | "rooms"
  | "is_vip"
  | "is_super_vip"
  | "discount_percent"
  | "discount_expires_at"
  | "created_at"
  | "distance_to_slope_m"
  | "location_lat"
  | "location_lng"
  | "ownership_verified"
>;

export type LandingHotel = LandingProperty &
  Pick<PropertyRow, "hotel_stars" | "is_b2b_partner" | "room_type">;

export type LandingSaleProperty = LandingProperty &
  Pick<
    PropertyRow,
    | "sale_price_gel"
    | "sale_price_currency"
    | "type"
    | "area_sqm"
    | "construction_status"
    | "construction_progress_percent"
    | "house_rules"
    | "roi_percent"
  >;

export type LandingService = Pick<
  Tables<"public_services">,
  | "id"
  | "title"
  | "category"
  | "location"
  | "photos"
  | "price"
  | "price_unit"
  | "discount_percent"
  | "discount_expires_at"
  | "best_active_menu_item_discount_percent"
  | "created_at"
  | "is_vip"
  | "is_super_vip"
  | "schedule"
  | "operating_hours"
  | "has_whatsapp"
  | "vehicle_capacity"
  | "transport_type"
  | "vehicle_make"
  | "route"
  | "routes"
  | "salary_type"
  | "salary_min"
  | "salary_max"
  | "salary_daily"
  | "salary_range"
  | "ownership_verified"
>;

export type LandingEmploymentExtras = Pick<
  Tables<"public_services">,
  | "position"
  | "description"
  | "work_schedule"
  | "employment_schedule"
  | "employment_type"
>;

export type LandingBlogPost = Pick<
  Tables<"blog_posts">,
  "id" | "slug" | "title" | "excerpt" | "image_url" | "published_at" | "created_at"
>;

/** A home-row post in `locale`: its translation, else the Georgian post (C60). */
export function toLandingBlogPost(
  row: LandingBlogPost &
    Pick<
      Tables<"blog_posts">,
      | "content"
      | "title_en"
      | "excerpt_en"
      | "content_en"
      | "title_ru"
      | "excerpt_ru"
      | "content_ru"
    >,
  locale: string,
): LandingBlogPost {
  const { title, excerpt } = localizeBlogPost(row, locale);
  return {
    id: row.id,
    slug: row.slug,
    title,
    excerpt,
    image_url: row.image_url,
    published_at: row.published_at,
    created_at: row.created_at,
  };
}
