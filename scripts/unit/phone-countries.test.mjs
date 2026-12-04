import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PHONE_COUNTRIES,
  dialCode,
  nationalDigits,
  phoneCountry,
  withCountry,
} from "../../src/lib/utils/phone-countries.ts";
import { isForeignPhone } from "../../src/lib/utils/number.ts";

// C56: the phone fields' country picker. A field still holds 9 local Georgian
// digits or a foreign "+…" number; the picker only builds the latter.

const codes = [...new Set(PHONE_COUNTRIES.map(([, code]) => code))];

test("every country has one ISO code and a 1-3 digit calling code; Georgia is +995", () => {
  const isos = PHONE_COUNTRIES.map(([iso]) => iso);
  assert.equal(new Set(isos).size, isos.length);
  for (const [iso, code] of PHONE_COUNTRIES) {
    assert.match(iso, /^[A-Z]{2}$/);
    assert.match(code, /^[1-9]\d{0,2}$/);
  }
  assert.equal(dialCode("GE"), "995");
  assert.ok(PHONE_COUNTRIES.length > 240);
});

test("calling codes are prefix-free, so a number has at most one", () => {
  for (const a of codes)
    for (const b of codes)
      if (a !== b) assert.ok(!b.startsWith(a), `${a} prefixes ${b}`);
});

test("every country has a Georgian name in the table", () => {
  // Chrome has no Georgian locale data, so the names cannot come from Intl.
  const ka = new Intl.DisplayNames(["ka"], { type: "region" });
  for (const [iso, , name] of PHONE_COUNTRIES) {
    assert.match(name, /^[ა-ჿ][ა-ჿ ,.()'-]*$/, iso);
    // Node ships full ICU: the table is still CLDR's name.
    assert.equal(name, ka.of(iso), iso);
  }
});

test("every country has an English and a Russian name in Intl", () => {
  for (const locale of ["en", "ru"]) {
    const names = new Intl.DisplayNames([locale], {
      type: "region",
      fallback: "none",
    });
    for (const [iso] of PHONE_COUNTRIES) {
      const name = names.of(iso);
      assert.ok(name && name !== iso, `${locale}: no name for ${iso}`);
    }
  }
});

test("a number's country is the main one of its code, or the one picked", () => {
  assert.equal(phoneCountry("+12025550123", "GE"), "US");
  assert.equal(phoneCountry("+14165550123", "CA"), "CA");
  assert.equal(phoneCountry("+79161234567", "GE"), "RU");
  assert.equal(phoneCountry("+77011234567", "KZ"), "KZ");
  assert.equal(phoneCountry("+447700900123", "GE"), "GB");
  assert.equal(phoneCountry("+37493123456", "US"), "AM");
  assert.equal(phoneCountry("+995599123456", "GE"), "GE");
  // An unfinished or unknown code, and a local value.
  assert.equal(phoneCountry("+", "GE"), null);
  assert.equal(phoneCountry("+4", "GE"), null);
  assert.equal(phoneCountry("+99", "GE"), null);
  assert.equal(phoneCountry("599123456", "GE"), null);
});

test("the input shows the digits after the code", () => {
  assert.equal(nationalDigits("+37493123456", "AM"), "93123456");
  assert.equal(nationalDigits("+12025550123", "US"), "2025550123");
  assert.equal(nationalDigits("+374", "AM"), "");
});

test("a picked country never yields a bare code", () => {
  assert.equal(withCountry("AM", ""), "");
  assert.equal(withCountry("AM", " -()"), "");
  assert.equal(withCountry("AM", "0"), "");
  assert.equal(withCountry("XX", "93123456"), "");
});

test("a typed number is put after the code, without its trunk 0", () => {
  assert.equal(withCountry("AM", "093 12 34 56"), "+37493123456");
  assert.equal(withCountry("GB", "07700 900123"), "+447700900123");
  assert.equal(withCountry("TR", "0532 123 45 67"), "+905321234567");
  assert.equal(withCountry("US", "(202) 555-0123"), "+12025550123");
  // Where 0 is not the trunk prefix it is part of the number (libphonenumber's
  // example numbers): it stays, also while editing a stored number.
  assert.equal(withCountry("IT", "06 1234 5678"), "+390612345678");
  assert.equal(withCountry("CI", "01 23 45 6789"), "+2250123456789");
  assert.equal(withCountry("BJ", "01 95 12 34 56"), "+2290195123456");
  assert.equal(withCountry("GA", "06 03 12 34"), "+24106031234");
  assert.equal(withCountry("CG", "06 123 4567"), "+242061234567");
  // Another trunk prefix (Russia's 8) is not guessed at: kept as typed.
  assert.equal(withCountry("RU", "912 345 67 89"), "+79123456789");
});

test("a number has at most 15 digits", () => {
  assert.equal(withCountry("AM", "1234567890123456789"), "+374123456789012");
  assert.equal(withCountry("US", "1234567890123456789"), "+112345678901234");
});

test("a full-length number built for any country is a valid foreign one", () => {
  // The SQL/TS foreign rule refuses "+5" and 8 digits (the SMS code would
  // text it as a Georgian mobile), so a 6-digit number of a +5XX country (Saint
  // Pierre +508, Suriname +597, Falklands +500…) is refused: C56 keeps that.
  for (const [iso, code] of PHONE_COUNTRIES) {
    if (code === "995") continue;
    const value = withCountry(iso, "1234567890".slice(0, 12 - code.length));
    assert.ok(isForeignPhone(value), `${iso}: ${value}`);
  }
  assert.equal(isForeignPhone(withCountry("SR", "612345")), false);
});
