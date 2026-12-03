import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// The module imports its siblings without an extension (as Next resolves them):
// retry such a relative import with ".ts".
register(
  "data:text/javascript," +
    encodeURIComponent(
      "export async function resolve(specifier, context, next) {" +
        " try { return await next(specifier, context); } catch (error) {" +
        " if (/^\\.{1,2}\\//.test(specifier) && !/\\.[cm]?[jt]sx?$/.test(specifier))" +
        " return next(specifier + '.ts', context);" +
        " throw error; } }",
    ),
);
const {
  UPLOADER_SEGMENT,
  compareListings,
  propertyCardKind,
  publicListingRefs,
  serviceCardKind,
  uploaderPath,
} = await import("../../src/lib/uploader-listings.ts");

test("the uploader page lives at /user/<owner id>", () => {
  assert.equal(UPLOADER_SEGMENT, "user");
  assert.equal(
    uploaderPath("0b1f2c3d-0000-4000-8000-000000000001"),
    "/user/0b1f2c3d-0000-4000-8000-000000000001",
  );
  assert.equal(uploaderPath("a/b"), "/user/a%2Fb");
});

test("the listed (and counted) refs leave out QA seed listings", () => {
  const refs = publicListingRefs([
    { kind: "property", id: "11111111-0000-4000-8000-000000000001" },
    { kind: "service", id: "22222222-0000-4000-8000-000000000001" },
    { kind: "property", id: "facade00-0000-4000-8000-000000000001" },
    { kind: "service", id: "aae2ff00-0000-4000-8000-000000000001" },
    { kind: "other", id: "33333333-0000-4000-8000-000000000001" },
  ]);
  assert.deepEqual(
    refs.map((r) => r.id),
    [
      "11111111-0000-4000-8000-000000000001",
      "22222222-0000-4000-8000-000000000001",
    ],
  );
  assert.deepEqual(publicListingRefs(null), []);
});

test("each row is shown as its own detail route's card", () => {
  assert.equal(propertyCardKind({ is_for_sale: true, type: "hotel" }), "sales");
  assert.equal(propertyCardKind({ is_for_sale: false, type: "hotel" }), "hotels");
  assert.equal(propertyCardKind({ is_for_sale: false, type: "apartment" }), "apartments");
  assert.equal(propertyCardKind({ type: null }), "apartments");
  for (const category of ["food", "entertainment", "transport", "employment"])
    assert.equal(serviceCardKind({ category }), category);
  for (const category of ["cleaning", "handyman", "", null])
    assert.equal(serviceCardKind({ category }), "services");
});

test("SUPER VIP, then VIP, then newest, then id", () => {
  const rows = [
    { id: "b", created_at: "2026-12-01T10:00:00+00:00" },
    { id: "a", created_at: "2026-12-01T10:00:00+00:00" },
    { id: "c", created_at: "2026-12-02T10:00:00+00:00" },
    { id: "vip-old", created_at: "2026-01-01T00:00:00+00:00", is_vip: true },
    { id: "super", created_at: "2025-01-01T00:00:00+00:00", is_super_vip: true },
    { id: "no-date", created_at: null },
  ];
  assert.deepEqual(
    [...rows].sort(compareListings).map((r) => r.id),
    ["super", "vip-old", "c", "a", "b", "no-date"],
  );
});
