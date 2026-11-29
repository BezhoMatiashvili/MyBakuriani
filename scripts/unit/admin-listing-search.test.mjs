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
const { CATEGORY_VALUES, inCategory, searchListings } = await import(
  "../../src/lib/admin-listing-search.ts"
);

const nino = { display_name: "Nino", phone: "995599123456" };
const otherNino = { display_name: "Nino", phone: "+995577000111" };
const abroad = { display_name: "John", phone: "+447911123456" };
const landline = { display_name: "Levan", phone: null };

function row(n, owner_id, owner, extra = {}) {
  return {
    id: `00000000-0000-4000-8000-0000000000${n}`,
    owner_id,
    listing_number: 10000000 + n,
    title: `Listing ${n}`,
    phone: null,
    owner,
    kind: "property",
    ...extra,
  };
}

const rows = [
  row(11, "a", nino),
  row(12, "a", nino, { kind: "service", category: "food" }),
  row(13, "b", otherNino, { phone: "+995555222333" }),
  row(14, "c", abroad, { kind: "service", category: "cleaning" }),
  row(15, "d", landline, { phone: "+995447911123" }),
];

const found = (query) => searchListings(rows, query).map((r) => r.listing_number);
const NINO = [10000011, 10000012];

test("a listing ID gives everything its owner uploaded", () => {
  for (const q of [
    "10000012",
    " 10000011 ",
    "ID: 10000012",
    "id#10000011",
    "#10000012",
    "№ 10000011",
    rows[1].id,
    rows[1].id.toUpperCase(),
  ])
    assert.deepEqual(found(q), NINO, q);
});

test("an unknown or partial ID expands to nobody", () => {
  assert.deepEqual(found("10009999"), []);
  assert.deepEqual(found("1000001"), rows.map((r) => r.listing_number));
  assert.deepEqual(found("ID: 1000001"), rows.map((r) => r.listing_number));
});

test("a full phone number gives everything its owner uploaded", () => {
  for (const q of [
    "599123456",
    "599 12 34 56",
    "+995 599 123 456",
    "995599123456",
    "00995599123456",
    "(599) 12-34-56",
  ])
    assert.deepEqual(found(q), NINO, q);
});

test("a listing's contact phone finds its owner too", () => {
  assert.deepEqual(found("555 22 23 33"), [10000013]);
});

test("a foreign number is matched whole, with + or 00", () => {
  for (const q of ["+447911123456", "+44 7911 123456", "00447911123456"])
    assert.deepEqual(found(q), [10000014], q);
});

test("a number is never cut into another one", () => {
  // Its first 9 digits are row 15's Georgian landline.
  assert.deepEqual(found("447911123"), [10000015]);
  assert.deepEqual(found("447911123456"), []);
  assert.deepEqual(found("5991234567"), []);
});

test("part of a phone number does not match", () => {
  assert.deepEqual(found("599 12 34"), []);
});

test("digits inside other text are not read as a phone number", () => {
  assert.deepEqual(found("tel 599123456"), []);
});

test("a name shared by two accounts lists both", () => {
  assert.deepEqual(found("nino"), [10000011, 10000012, 10000013]);
});

test("a title still filters single rows", () => {
  assert.deepEqual(found("listing 14"), [10000014]);
});

test("an empty query keeps every row", () => {
  assert.equal(searchListings(rows, "  ").length, rows.length);
});

test("every dropdown value shows its own listings", () => {
  const count = (category) =>
    rows.filter((r) => inCategory(r, category)).length;
  assert.equal(count("all"), 5);
  assert.equal(count("property"), 3);
  assert.equal(count("food"), 1);
  assert.equal(count("services"), 1);
  for (const category of CATEGORY_VALUES)
    assert.doesNotThrow(() => count(category), category);
});
