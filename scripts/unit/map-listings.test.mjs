import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAP_LISTINGS_PATH,
  mapListingPins,
} from "../../src/lib/maps/map-listings.ts";

const row = (over) => ({
  id: "id",
  title: "title",
  location: "25-იანები",
  location_lat: 41.7,
  location_lng: 43.5,
  price_per_night: 100,
  sale_price: null,
  sale_price_gel: null,
  sale_price_currency: null,
  is_for_sale: false,
  is_vip: false,
  is_super_vip: false,
  photo: null,
  ...over,
});

// A resolver standing in for listingMapPoint: the row's own pin, else a fixed
// "zone centre", else nowhere.
const pointOf = (listing) =>
  listing.location_lat != null && listing.location_lng != null
    ? { lat: listing.location_lat, lng: listing.location_lng, approximate: false }
    : listing.location
      ? { lat: 41.746, lng: 43.538, approximate: true }
      : null;

test("the path is the route the hook asks", () => {
  assert.equal(MAP_LISTINGS_PATH, "/api/map-listings");
});

test("a rent map draws every rental, hotels too, and no sale", () => {
  const pins = mapListingPins(
    [
      row({ id: "apartment" }),
      row({ id: "hotel" }), // a hotel is a rental: is_for_sale false
      row({ id: "null-flag", is_for_sale: null }),
      row({ id: "sale", is_for_sale: true, sale_price: 90000 }),
    ],
    "rent",
    pointOf,
  );
  assert.deepEqual(
    pins.map((p) => p.id),
    ["apartment", "hotel", "null-flag"],
  );
});

test("a sale map draws every sale, with its price columns and no lari price", () => {
  const pins = mapListingPins(
    [
      row({ id: "rental" }),
      row({
        id: "sale",
        is_for_sale: true,
        price_per_night: 55,
        sale_price: 90000,
        sale_price_gel: 243000,
        sale_price_currency: "GEL",
      }),
    ],
    "sale",
    pointOf,
  );
  assert.equal(pins.length, 1);
  assert.deepEqual(pins[0].sale, {
    sale_price: 90000,
    sale_price_gel: 243000,
    sale_price_currency: "GEL",
  });
  assert.equal("price" in pins[0], false);
});

test("a listing with no pin sits at its zone's centre and is marked approximate", () => {
  const [exact, approx] = mapListingPins(
    [
      row({ id: "exact" }),
      row({ id: "approx", location_lat: null, location_lng: null }),
    ],
    "rent",
    pointOf,
  );
  assert.equal(exact.approximate, undefined);
  assert.deepEqual([approx.lat, approx.lng, approx.approximate], [41.746, 43.538, true]);
});

test("a listing with no place at all is left out, the rest keep their order", () => {
  const pins = mapListingPins(
    [
      row({ id: "a" }),
      row({ id: "lost", location: null, location_lat: null, location_lng: null }),
      row({ id: "b" }),
    ],
    "rent",
    pointOf,
  );
  assert.deepEqual(
    pins.map((p) => p.id),
    ["a", "b"],
  );
});

test("a rental with no price gets the pin glyph, not 0 ₾; VIP flags and photo carry over", () => {
  const [pin] = mapListingPins(
    [
      row({
        price_per_night: null,
        is_vip: true,
        is_super_vip: null,
        photo: "https://x/p.jpg",
      }),
    ],
    "rent",
    pointOf,
  );
  assert.equal("price" in pin, false);
  assert.equal(pin.isVip, true);
  assert.equal(pin.isSuperVip, false);
  assert.equal(pin.photo, "https://x/p.jpg");
  assert.equal(mapListingPins([row({ price_per_night: 120 })], "rent", pointOf)[0].price, 120);
});

test("nothing in, nothing out", () => {
  assert.deepEqual(mapListingPins([], "rent", pointOf), []);
  assert.deepEqual(mapListingPins([], "sale", pointOf), []);
});
