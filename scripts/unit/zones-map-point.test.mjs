import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FALLBACK_ZONES,
  listingMapPoint,
} from "../../src/lib/zones/types.ts";

// The prod zone rows of 2026-12-02: the same four names and centres as the
// fallback list, plus the inactive "other" row at 0, 0.
const OTHER = {
  ...FALLBACK_ZONES[0],
  id: "other",
  slug: "other",
  name_ka: "სხვა",
  lat: 0,
  lng: 0,
  is_active: false,
};
const ZONES = [...FALLBACK_ZONES, OTHER];
const DIDVELI = FALLBACK_ZONES.find((z) => z.slug === "didveli");
const CENTRI = FALLBACK_ZONES.find((z) => z.slug === "centri");

test("a listing with its own pin is drawn there, exactly", () => {
  assert.deepEqual(
    listingMapPoint(ZONES, {
      location: DIDVELI.name_ka,
      location_lat: 41.7401,
      location_lng: 43.5102,
    }),
    { lat: 41.7401, lng: 43.5102, approximate: false },
  );
  // Whatever the zone says: the pin wins, and no zone is needed for it.
  assert.deepEqual(
    listingMapPoint([], {
      location: "nowhere",
      location_lat: 41.74,
      location_lng: 43.51,
    }),
    { lat: 41.74, lng: 43.51, approximate: false },
  );
});

test("coordinates read as strings count, an unreadable value is no pin", () => {
  assert.deepEqual(
    listingMapPoint(ZONES, {
      location: DIDVELI.name_ka,
      location_lat: "41.7401",
      location_lng: "43.5102",
    }),
    { lat: 41.7401, lng: 43.5102, approximate: false },
  );
  for (const [lat, lng] of [
    [null, null],
    [undefined, undefined],
    ["", ""],
    [Number.NaN, 43.5],
    ["abc", "43.5"],
    [41.74, null], // half a pin is no pin
    [null, 43.5],
  ]) {
    assert.deepEqual(
      listingMapPoint(ZONES, {
        location: DIDVELI.name_ka,
        location_lat: lat,
        location_lng: lng,
      }),
      { lat: DIDVELI.lat, lng: DIDVELI.lng, approximate: true },
      `${lat}, ${lng}`,
    );
  }
});

test("(0, 0) is no pin: the zone centre is used", () => {
  assert.deepEqual(
    listingMapPoint(ZONES, {
      location: CENTRI.name_ka,
      location_lat: 0,
      location_lng: 0,
    }),
    { lat: CENTRI.lat, lng: CENTRI.lng, approximate: true },
  );
});

test("no pin: the centre of the zone the location names, marked approximate", () => {
  for (const zone of FALLBACK_ZONES) {
    assert.deepEqual(
      listingMapPoint(ZONES, {
        location: zone.name_ka,
        location_lat: null,
        location_lng: null,
      }),
      { lat: zone.lat, lng: zone.lng, approximate: true },
      zone.name_ka,
    );
  }
});

test("a messy location still finds its zone (a name token, a longer text)", () => {
  assert.deepEqual(listingMapPoint(ZONES, { location: "ცენტრი" }), {
    lat: CENTRI.lat,
    lng: CENTRI.lng,
    approximate: true,
  });
  assert.deepEqual(
    listingMapPoint(ZONES, { location: "ბინა დიდველი / კრისტალის მიმდებარე" }),
    { lat: DIDVELI.lat, lng: DIDVELI.lng, approximate: true },
  );
});

test("nothing to place: no pin and no zone, or a zone with no centre -> null", () => {
  assert.equal(listingMapPoint(ZONES, { location: "Tbilisi" }), null);
  assert.equal(listingMapPoint(ZONES, { location: null }), null);
  assert.equal(listingMapPoint(ZONES, {}), null);
  assert.equal(listingMapPoint([], { location: DIDVELI.name_ka }), null);
  // The "other" zone sits at 0, 0: it places nothing, it is not Null Island.
  assert.equal(listingMapPoint(ZONES, { location: OTHER.name_ka }), null);
});
