// Numeric input text (NumberField): a lari amount may use a comma for tetri;
// elsewhere a comma is a grouping mark and is dropped, as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clampNumericString,
  commaToDot,
  sanitizeNumericString,
} from "../../src/lib/utils/number.ts";

const money = (raw) =>
  sanitizeNumericString(raw, { allowDecimal: true, commaDecimal: true });

// What NumberField does on blur for a money field.
const blur = (text) => clampNumericString(commaToDot(text), { decimals: 2 });

test("typing keeps the dot of a decimal in progress", () => {
  assert.equal(sanitizeNumericString("1.", { allowDecimal: true }), "1.");
  assert.equal(money("1."), "1.");
  assert.equal(money("1,"), "1,");
});

test("commaDecimal: a comma is kept, then read as the decimal point", () => {
  assert.equal(money("1,5"), "1,5");
  assert.equal(blur(money("1,5")), "1.5");
  assert.equal(blur(money("0,25")), "0.25");
  assert.equal(blur(money("1.5")), "1.5");
});

test("commaDecimal: a grouped number is rejected, not read as another one", () => {
  // "1,000" must not become 1, nor "55,000" 55.
  assert.equal(blur(money("1,000")), "");
  assert.equal(blur(money("55,000")), "");
  assert.equal(money("1,5,5"), "1,55");
});

test("without commaDecimal a comma is dropped as before", () => {
  assert.equal(
    sanitizeNumericString("55,000", { allowDecimal: true }),
    "55000",
  );
  assert.equal(sanitizeNumericString("55,000"), "55000");
});
