import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deleteWarnings,
  isListingKind,
  isOwnListingFile,
  isPlainFileUrl,
} from "../../src/lib/listings/delete.ts";

const OWNER = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";

test("only property and service are listing kinds", () => {
  assert.equal(isListingKind("property"), true);
  assert.equal(isListingKind("service"), true);
  assert.equal(isListingKind("profiles"), false);
});

test("a delete removes only photos and menus in the owner's own folder", () => {
  const own = (bucket, path) => isOwnListingFile({ bucket, path }, OWNER);
  assert.equal(own("property-photos", `${OWNER}/a-wm.jpg`), true);
  assert.equal(own("restaurant-menus", `${OWNER}/menu.pdf`), true);
  // A URL the owner pasted from someone else's listing.
  assert.equal(own("property-photos", `${OTHER}/a-wm.jpg`), false);
  assert.equal(own("property-photos", `${OWNER}/../${OTHER}/a-wm.jpg`), false);
  // Buckets a listing's URL columns must never reach into.
  assert.equal(own("avatars", `${OWNER}/me.jpg`), false);
  assert.equal(own("ownership-documents", `${OWNER}/id.jpg`), false);
});

test("a file is removed only under the URL that spells it as stored", () => {
  const file = { bucket: "property-photos", path: `${OWNER}/abc-wm.jpg` };
  const base = "https://x.supabase.co/storage/v1/object/public/property-photos";
  assert.equal(isPlainFileUrl(`${base}/${OWNER}/abc-wm.jpg`, file), true);
  assert.equal(isPlainFileUrl(`${base}/${OWNER}/abc-wm.jpg?v=2`, file), true);
  // Each of these parses to the same object, which another row may still use.
  for (const spelled of ["%61bc-wm.jpg", "s/../abc-wm.jpg", "abc-wm.jpg\n"]) {
    assert.equal(isPlainFileUrl(`${base}/${OWNER}/${spelled}`, file), false);
  }
});

test("the dialog warns only about what the listing actually has", () => {
  const none = {
    bookings: 0,
    upcomingBookings: 0,
    openCallOuts: 0,
    openServiceCallOuts: 0,
    jobApplications: 0,
    promotion: false,
  };
  assert.deepEqual(deleteWarnings(none), []);
  assert.deepEqual(
    deleteWarnings({ ...none, bookings: 3, upcomingBookings: 1, promotion: true }),
    [
      { key: "upcomingBookings", count: 1 },
      { key: "bookingHistory", count: 3 },
      { key: "promotion", count: 1 },
    ],
  );
  assert.deepEqual(
    deleteWarnings({ ...none, openCallOuts: 2, jobApplications: 4 }),
    [
      { key: "openCallOuts", count: 2 },
      { key: "jobApplications", count: 4 },
    ],
  );
  // A cleaner deleting the service their call-outs picked.
  assert.deepEqual(deleteWarnings({ ...none, openServiceCallOuts: 1 }), [
    { key: "openServiceCallOuts", count: 1 },
  ]);
});
