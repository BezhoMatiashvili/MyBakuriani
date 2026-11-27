import { test } from "node:test";
import assert from "node:assert/strict";
import { keywordFilter, rankByKeyword } from "../../src/lib/search/keyword.ts";
import {
  blankCountsAsOne,
  stayNights,
} from "../../src/lib/search/rentSearchQuery.ts";

// Shaped like the live listings the old search got wrong.
const DOCS = {
  didveliFlat: {
    kind: "property",
    type: "apartment",
    title: "კრისტალ რეზიდენსი",
    location: "დიდველი / კრისტალი",
    body: "ბინა ბუხრით, ახლოს არის რესტორანი და გასართობი ცენტრი",
    forSale: false,
    capacity: 4,
    amenities: ["fireplace", "wifi"],
  },
  cottage: {
    kind: "property",
    type: "cottage",
    title: "New Bakuriani",
    location: "25-იანები",
    body: null,
    forSale: false,
    capacity: 10,
    amenities: ["parking"],
  },
  saleFlat: {
    kind: "property",
    type: "flat",
    title: "Ვილა დელუქსი",
    location: "ცენტრი / პარკი",
    body: "ოროთახიანი აპარტამენტი",
    forSale: true,
    capacity: null,
  },
  boldTitle: {
    kind: "property",
    type: "hotel",
    title: "𝐁𝐚𝐤𝐮𝐫𝐢𝐚𝐧𝐢 𝐈𝐍𝐍",
    location: "25-იანები",
    body: "№313, წაქაძის 100",
    forSale: false,
    capacity: null,
  },
  taxi: {
    kind: "service",
    type: "transport",
    title: "ანზორი",
    location: null,
    body: "თბილისი - ბაკურიანი - თბილისი",
  },
  job: {
    kind: "service",
    type: "employment",
    title: "სასტუმრო კოხტა ბაკურიანი მიმტანის დამხმარე/მიმტანი",
    location: "კოხტა / მიტარბი",
    body: "სრული განაკვეთი",
  },
  fun: {
    kind: "service",
    type: "entertainment",
    title: "Skiბაკურიანი",
    location: "25-იანები",
    body: "სათხილამურო სკოლა",
  },
  post: {
    kind: "post",
    title: "ზამთარი ბაკურიანში Winter in Bakuriani",
    body: "რესტორანი და საბაგირო",
  },
};
const NAMES = Object.keys(DOCS);

function search(query) {
  const found = rankByKeyword(query, NAMES, (name) => DOCS[name]);
  return { ...found, items: [...found.items].sort() };
}
const exact = (query, expected) =>
  assert.deepEqual(
    search(query),
    { items: [...expected].sort(), partial: false },
    query,
  );

test("a property type word finds the type in all three languages", () => {
  for (const q of ["ბინა", "ბინაში", "apartment", "flat", "квартира", "bina"]) {
    exact(q, ["didveliFlat", "saleFlat"]);
  }
  for (const q of ["კოტეჯი", "cottage", "коттедж", "коттеджи"]) {
    exact(q, ["cottage"]);
  }
});

test("an area is found with Georgian endings and in other scripts", () => {
  for (const q of ["დიდველი", "დიდველზე", "didveli", "Дидвели", "crystal"]) {
    exact(q, ["didveliFlat"]);
  }
  for (const q of ["25 იანები", "25-იანებთან", "25იანები", "25 ianebi"]) {
    exact(q, ["cottage", "boldTitle", "fun"]);
  }
});

test("a service category never matches a mention in a description", () => {
  // No food listing: the flat "near a restaurant" is not one. The post is
  // not either: its title does not say so.
  for (const q of ["რესტორანი", "restaurant", "ресторан"]) exact(q, []);
  for (const q of ["ტრანსპორტი", "taxi", "такси"]) exact(q, ["taxi"]);
  for (const q of ["ვაკანსია", "job", "работа"]) exact(q, ["job"]);
  exact("გასართობი", ["fun"]);
});

test("rent and sale are strict for properties", () => {
  exact("იყიდება ბინა", ["saleFlat"]);
  exact("квартира в аренду", ["didveliFlat"]);
});

test("a head count filters by capacity, a blank one counting as 1", () => {
  exact("4 კაცზე", ["didveliFlat", "cottage"]);
  exact("1 guest", ["didveliFlat", "cottage", "saleFlat", "boldTitle"]);
  exact("на 8 человек", ["cottage"]);
});

test("every word must match; the resort's own name is filler", () => {
  exact("ბინა დიდველზე", ["didveliFlat"]);
  exact("ბინა ბაკურიანში", ["didveliFlat", "saleFlat"]);
  exact("ბუხარი", ["didveliFlat"]);
  exact("fireplace didveli", ["didveliFlat"]);
});

test("bold letters, capitals, brand words and numbers", () => {
  exact("inn", ["boldTitle"]);
  exact("ვილა", ["saleFlat"]);
  exact("313", ["boldTitle"]);
  exact("31", []);
});

test("nothing exact: the closest listings, strict words still required", () => {
  const near = search("კოტეჯი დიდველზე");
  assert.equal(near.partial, true);
  assert.deepEqual(near.items, ["cottage", "didveliFlat"]);
  // No food anywhere, so no partial list of flats either.
  assert.deepEqual(search("რესტორანი დიდველზე"), {
    items: [],
    partial: false,
  });
});

test("gibberish finds nothing", () => {
  for (const q of ["xyzqwv", "zzzz", "!!!", "pizza"]) exact(q, []);
});

test("a short word is the whole word, with or without its ending", () => {
  const finds = (query, body) =>
    keywordFilter(query)({ kind: "service", title: "x", body });
  for (const [query, body] of [
    ["tv", "TV და Wi-Fi"],
    ["სპა", "სპა-ცენტრი"],
    ["спа", "სპა და აუზი"],
    ["ბარი", "ბარში და ბარით"],
    ["bar", "ბარი"],
    ["ski", "Skiბაკურიანი"],
    ["ski", "skiing lessons"],
    ["ორბი", "ორბისთან"],
    ["ტბა", "ტბასთან"],
  ]) {
    assert.equal(finds(query, body), true, `${query} in ${body}`);
  }
  for (const [query, body] of [
    ["tv", "ერთი თვე"],
    ["спа", "две спальни"],
    ["spa", "a spacious flat"],
    ["bar", "ბარბექიუს ზონა"],
  ]) {
    assert.equal(finds(query, body), false, `${query} not in ${body}`);
  }
});

test("a repeated word counts once", () => {
  // Counted twice, "zzzz" would outweigh the cottage and leave nothing.
  assert.deepEqual(search("კოტეჯი zzzz zzzz"), {
    items: ["cottage"],
    partial: true,
  });
});

test("only the first ten distinct words are searched", () => {
  const body = "alfa bravo delta echo golf juliet india kilo lima mango";
  const doc = { kind: "service", title: "x", body };
  assert.equal(keywordFilter(`${body} zzzz`)(doc), true);
  assert.equal(keywordFilter(`zzzz ${body}`)(doc), false);
});

test("keywordFilter needs every word and lets an empty box pass", () => {
  assert.equal(keywordFilter("")(DOCS.taxi), true);
  assert.equal(keywordFilter("   ")(DOCS.taxi), true);
  assert.equal(keywordFilter("!!!")(DOCS.taxi), false);
  assert.equal(keywordFilter("tbilisi")(DOCS.taxi), true);
  assert.equal(keywordFilter("ანზორი batumi")(DOCS.taxi), false);
});

test("a blank number counts as 1", () => {
  assert.equal(blankCountsAsOne("rooms", 1), "rooms.gte.1,rooms.is.null");
  assert.equal(blankCountsAsOne("capacity", 2), null);
});

test("the nights a dated search covers", () => {
  assert.deepEqual(stayNights("2026-12-30", "2027-01-02"), {
    from: "2026-12-30",
    to: "2027-01-02",
  });
  assert.deepEqual(stayNights("2026-12-31", undefined), {
    from: "2026-12-31",
    to: "2027-01-01",
  });
  assert.deepEqual(stayNights("2026-12-10", "2026-12-09"), {
    from: "2026-12-10",
    to: "2026-12-11",
  });
  // Bounded: every booked row in the range is read.
  assert.deepEqual(stayNights("2026-12-01", "2100-01-01"), {
    from: "2026-12-01",
    to: "2027-05-30",
  });
  // A hand-edited year the database cannot count on from.
  assert.equal(stayNights("9999-12-31", undefined), null);
  assert.deepEqual(stayNights("2099-12-31", "9999-12-31"), {
    from: "2099-12-31",
    to: "2100-06-29",
  });
  assert.equal(stayNights("2026-02-30", undefined), null);
  assert.equal(stayNights("soon", "2026-12-01"), null);
  assert.equal(stayNights(undefined, "2026-12-01"), null);
});
