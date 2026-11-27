import { test } from "node:test";
import assert from "node:assert/strict";
import {
  groupGePhone,
  hasValidWhatsapp,
  isForeignPhone,
  isGeLandline,
  isValidContactPhone,
  isValidGeContactPhone,
  isValidGePhone,
  isValidPhone,
  sanitizeGePhone,
  toDialE164,
  toGeContactE164,
  toLocalGePhone,
  toMobileE164,
  toStoredPhone,
} from "../../src/lib/utils/number.ts";
import { toCanonicalGePhone } from "../../src/lib/sms/phone.ts";
import { localToE164 } from "../../src/lib/auth/phone.ts";

// C56: a listing's or company's contact phone may be a Georgian mobile or a
// landline; any contact field may hold a foreign number; everything texted or
// signed in with stays a Georgian mobile (5XX XX XX XX).

const LANDLINES = [
  "322123456", // Tbilisi 32
  "367241234", // Bakuriani / Borjomi 367
  "341123456", // Rustavi
  "350123456", // Telavi
  "370123456", // Gori
  "373123456", // Mtskheta
  "415123456", // Zugdidi
  "422123456", // Batumi
  "431123456", // Kutaisi
  "493123456", // Poti
  "790123456", // MagtiFix home phone
  "791123456", // Silknet home phone
];

const NOT_CONTACT = [
  "706123456", // VoIP, not internationally diallable
  "707123456",
  "800123456", // toll-free
  "900123456", // premium-rate
  "995123456", // 9 digits that start with 995 are not a number
  "330123456", // no such range
  "32212345", // 8 digits
  "3221234567", // 10 digits
  "0322123456", // a trunk 0 is the field's to drop, not the validator's
  "",
];

test("a contact phone is a mobile or a Georgian landline", () => {
  assert.equal(isValidGeContactPhone("599123456"), true);
  assert.equal(isValidGeContactPhone("599 12 34 56"), true);
  for (const landline of LANDLINES) {
    assert.equal(isValidGeContactPhone(landline), true, landline);
  }
  for (const value of NOT_CONTACT) {
    assert.equal(isValidGeContactPhone(value), false, value);
  }
  assert.equal(isValidGeContactPhone(null), false);
  assert.equal(isValidGeContactPhone(undefined), false);
});

test("mobile-only checks still refuse a landline", () => {
  for (const landline of LANDLINES) {
    assert.equal(isValidGePhone(landline), false, landline);
    assert.equal(hasValidWhatsapp(`+995${landline}`), false, landline);
    assert.equal(toMobileE164(`+995${landline}`), null, landline);
  }
  assert.equal(isValidGePhone("599123456"), true);
});

test("isGeLandline is a landline, never a mobile (sign-in words its refusal with it)", () => {
  for (const landline of LANDLINES) {
    assert.equal(isGeLandline(landline), true, landline);
  }
  for (const value of ["599123456", ...NOT_CONTACT]) {
    assert.equal(isGeLandline(value), false, value);
  }
  assert.equal(isGeLandline(null), false);
  assert.equal(isGeLandline(undefined), false);
});

test("sanitizeGePhone keeps the local number of typed, pasted or stored text", () => {
  const cases = [
    ["0322 12 34 56", "322123456"],
    ["+995 32 212 34 56", "322123456"],
    ["00995 32 212 34 56", "322123456"],
    ["+995 0322 12 34 56", "322123456"],
    ["995322123456", "322123456"],
    ["+995 599 12 34 56", "599123456"],
    ["995599123456", "599123456"],
    ["0599123456", "599123456"],
    ["599-12-34-56", "599123456"],
    // while typing: a short "995…" stays, and a 0 stays until the 10th digit,
    // so deleting the 5 of "507 12 34 56" keeps the 0 behind it
    ["5991", "5991"],
    ["995", "995"],
    ["995123456", "995123456"],
    ["0", "0"],
    ["032212345", "032212345"],
    ["07 12 34 56", "07123456"],
    // a field holds 9 digits at most
    ["5991234567", "599123456"],
    ["", ""],
    [null, ""],
    [undefined, ""],
  ];
  for (const [input, expected] of cases) {
    assert.equal(sanitizeGePhone(input), expected, String(input));
  }
});

test("groupGePhone groups mobiles exactly as PhoneInput did, Tbilisi 2-3-2-2", () => {
  // PhoneInput's grouping before C56, for every prefix of a mobile.
  const before = (raw) => {
    const d = raw.replace(/\D/g, "").slice(0, 9);
    if (d.length <= 3) return d;
    if (d.length <= 5) return `${d.slice(0, 3)} ${d.slice(3)}`;
    if (d.length <= 7) return `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5)}`;
    return `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
  };
  const mobile = "599123456";
  for (let n = 0; n <= mobile.length; n += 1) {
    assert.equal(groupGePhone(mobile.slice(0, n)), before(mobile.slice(0, n)));
  }
  assert.equal(groupGePhone("322123456"), "32 212 34 56");
  assert.equal(groupGePhone("3"), "3");
  assert.equal(groupGePhone("32"), "32");
  assert.equal(groupGePhone("322"), "32 2");
  assert.equal(groupGePhone("32212"), "32 212");
  assert.equal(groupGePhone("322123"), "32 212 3");
  assert.equal(groupGePhone("367241234"), "367 24 12 34");
  assert.equal(groupGePhone("790123456"), "790 12 34 56");
});

test("toGeContactE164 dials a mobile or a landline and never truncates", () => {
  const cases = [
    ["+995322123456", "+995322123456"],
    ["322123456", "+995322123456"],
    ["0322 12 34 56", "+995322123456"],
    ["032 2 00 00 00", "+995322000000"],
    ["00995 367 24 12 34", "+995367241234"],
    ["+995 790 12 34 56", "+995790123456"],
    ["+995599123456", "+995599123456"],
    ["706 12 34 56", null],
    ["+995 800 12 34 56", null],
    ["995123456", null],
    ["5991234567", null],
    ["9955991234567", null],
    ["", null],
    [null, null],
    [undefined, null],
    [599123456, null],
  ];
  for (const [input, expected] of cases) {
    assert.equal(toGeContactE164(input), expected, String(input));
  }
});

test("toMobileE164 and toDialE164 agree on every Georgian mobile", () => {
  for (const value of [
    "599123456",
    "+995599123456",
    "995599123456",
    "+995 599 12 34 56",
    "555 11 11 11",
  ]) {
    assert.equal(toMobileE164(value), toGeContactE164(value), value);
    assert.equal(toDialE164(value), toGeContactE164(value), value);
  }
});

// Foreign numbers ----------------------------------------------------------

const FOREIGN = [
  "+447911123456",
  "+79161234567",
  "+972501234567",
  "+322123456", // 9 digits that look like a Tbilisi landline without the "+"
  "+5511912345678",
];

const NOT_FOREIGN = [
  "+995599123456",
  "+551191234", // "+5" and 8 digits: the SMS code would read a Georgian mobile
  "+0447911123",
  "+123456", // 6 digits
  "+1234567890123456", // 16 digits
  "447911123456", // no "+"
  "599123456",
  "+",
  "",
];

// What PhoneInput shows for a held value, and what it holds after typing.
const shown = (value) => (value.startsWith("+") ? value : groupGePhone(value));
const type = (keys) =>
  [...keys].reduce((value, key) => sanitizeGePhone(shown(value) + key), "");

test("typing + or 00 switches a field to a foreign number", () => {
  assert.equal(type("+"), "+");
  assert.equal(type("+44"), "+44");
  assert.equal(type("+447911123456"), "+447911123456");
  assert.equal(type("0"), "0");
  assert.equal(type("00"), "+");
  assert.equal(type("00447911123456"), "+447911123456");
});

test("typing Georgia's own code falls back to the local number", () => {
  assert.equal(type("+9"), "+9");
  assert.equal(type("+99"), "+99");
  assert.equal(type("+995"), "");
  assert.equal(type("+995599123456"), "599123456");
  assert.equal(type("00995599123456"), "599123456");
  assert.equal(type("0322123456"), "322123456");
});

test("a pasted foreign number is kept whole, never cut into a +995 one", () => {
  const cases = [
    ["+44 7911 123456", "+447911123456"],
    ["0044 7911 123456", "+447911123456"],
    ["(+44) 7911 123456", "+447911123456"],
    ["‪+44 7911 123456‬", "+447911123456"],
    ["+7 916 123-45-67", "+79161234567"],
    ["+55 11 91234-5678", "+5511912345678"],
    ["+1234567890123456789", "+123456789012345"],
    ["+995 599 12 34 56", "599123456"],
    ["(+995) 599 12 34 56", "599123456"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(sanitizeGePhone(input), expected, input);
  }
});

test("a stored number loads into a field in the shape it was typed", () => {
  assert.equal(toLocalGePhone("+447911123456"), "+447911123456");
  assert.equal(toLocalGePhone("+995599123456"), "599123456");
  assert.equal(toLocalGePhone("599123456"), "599123456");
  for (const value of ["599123456", "+447911123456"]) {
    assert.equal(toLocalGePhone(toStoredPhone(value)), value, value);
  }
  assert.equal(toStoredPhone("599123456"), "+995599123456");
  assert.equal(toStoredPhone("+447911123456"), "+447911123456");
});

test("isForeignPhone: the rule SQL is_foreign_phone repeats", () => {
  for (const value of FOREIGN) assert.equal(isForeignPhone(value), true, value);
  for (const value of NOT_FOREIGN) {
    assert.equal(isForeignPhone(value), false, value);
  }
  assert.equal(isForeignPhone("+44 (7911) 123-456"), true);
  assert.equal(isForeignPhone(null), false);
});

test("contact fields take a foreign number; Georgian-only checks do not", () => {
  for (const value of FOREIGN) {
    assert.equal(isValidPhone(value), true, value);
    assert.equal(isValidContactPhone(value), true, value);
    assert.equal(isValidGePhone(value), false, value);
    assert.equal(isValidGeContactPhone(value), false, value);
    assert.equal(isGeLandline(value), false, value);
    assert.equal(hasValidWhatsapp(value), true, value);
  }
  // A "+…" value is never read as a Georgian number by its digits.
  assert.equal(isValidPhone("+551191234"), false);
  assert.equal(isValidContactPhone("+551191234"), false);
  assert.equal(isValidPhone("599123456"), true);
  assert.equal(isValidPhone("322123456"), false);
  assert.equal(isValidContactPhone("322123456"), true);
});

test("a foreign number is dialled and opened in WhatsApp as it is", () => {
  for (const value of FOREIGN) {
    assert.equal(toDialE164(value), value, value);
    assert.equal(toMobileE164(value), value, value);
  }
  assert.equal(toDialE164("+44 7911-123 456"), "+447911123456");
  assert.equal(toDialE164("+995322123456"), "+995322123456");
  assert.equal(toMobileE164("+995322123456"), null);
  assert.equal(toDialE164("+123"), null);
  assert.equal(toDialE164(null), null);
  assert.equal(toMobileE164(599123456), null);
});

test("no valid foreign number can be texted or signed in with", () => {
  // The SMS and sign-in code drops the "+", so a foreign number must never
  // look Georgian by its digits. Every length, every leading digit.
  let checked = 0;
  for (let length = 7; length <= 15; length += 1) {
    for (let lead = 1; lead <= 9; lead += 1) {
      for (const fill of ["0", "1", "5", "9"]) {
        const value = `+${lead}${fill.repeat(length - 1)}`;
        if (!isForeignPhone(value)) continue;
        checked += 1;
        assert.equal(toCanonicalGePhone(value), null, value);
      }
    }
  }
  assert.ok(checked > 200, String(checked));
  for (const value of FOREIGN) {
    assert.equal(toCanonicalGePhone(value), null, value);
    assert.equal(localToE164(value), null, value);
  }
});
