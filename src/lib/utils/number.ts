/**
 * Numeric input helpers — single source of truth for the validation/limiting
 * rules applied by NumberField and the various hand-rolled numeric controls.
 *
 * All form state in this codebase is stored as strings (`useState("")`), so the
 * helpers operate on strings and return strings/numbers without forcing a state
 * type change at the call sites.
 */

export interface SanitizeOptions {
  allowNegative?: boolean;
  allowDecimal?: boolean;
  /**
   * Keep a typed comma instead of dropping it, for a field of lari with tetri
   * ("1,5" must not become 15); commaToDot() reads it once typing ends. Off by
   * default: elsewhere "55,000" is a grouped number.
   */
  commaDecimal?: boolean;
}

/**
 * Strip everything that isn't part of a valid number *while typing*. Keeps
 * intermediate states like "12." or a lone "-" so the field stays editable;
 * final correctness is enforced by clampNumber() on blur/submit.
 */
export function sanitizeNumericString(
  raw: string,
  {
    allowNegative = false,
    allowDecimal = false,
    commaDecimal = false,
  }: SanitizeOptions = {},
): string {
  if (!raw) return "";
  const comma = allowDecimal && commaDecimal;
  let s = raw.replace(
    comma ? /[^0-9.,\-]/g : allowDecimal ? /[^0-9.\-]/g : /[^0-9\-]/g,
    "",
  );

  const negative = allowNegative && s.startsWith("-");
  s = s.replace(/-/g, "");

  if (allowDecimal) {
    const first = s.search(comma ? /[.,]/ : /\./);
    if (first !== -1) {
      // collapse any further separators
      s =
        s.slice(0, first + 1) +
        s.slice(first + 1).replace(comma ? /[.,]/g : /\./g, "");
    }
  }

  return (negative ? "-" : "") + s;
}

/**
 * A comma typed as the decimal point ("1,5", "0,25") becomes a dot. Any other
 * comma is left, so the text reads as invalid rather than as a different
 * number ("1,000" is neither 1 nor stored).
 */
export function commaToDot(value: string): string {
  return /^\d*,\d{0,2}$/.test(value) ? value.replace(",", ".") : value;
}

/** Parse a numeric string to a finite number, or null if empty/invalid. */
export function parseNumeric(value: string): number | null {
  if (value == null || value.trim() === "" || value === "-" || value === ".") {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export interface ClampOptions {
  min?: number;
  max?: number;
  integer?: boolean;
  /** Round to this many decimal places (ignored when integer is true). */
  decimals?: number;
}

/** Round (integer/decimals) then clamp into [min, max]. */
export function clampNumber(
  n: number,
  { min, max, integer, decimals }: ClampOptions = {},
): number {
  let v = n;
  if (integer) {
    v = Math.round(v);
  } else if (typeof decimals === "number") {
    const factor = 10 ** decimals;
    v = Math.round(v * factor) / factor;
  }
  if (typeof min === "number" && v < min) v = min;
  if (typeof max === "number" && v > max) v = max;
  return v;
}

/**
 * Clamp a numeric string and return it as a string. Empty/invalid input returns
 * "" so required-field checks still see an empty value.
 */
export function clampNumericString(
  value: string,
  opts: ClampOptions = {},
): string {
  const n = parseNumeric(value);
  if (n === null) return "";
  return String(clampNumber(n, opts));
}

/**
 * A Georgian mobile number: exactly 9 digits, leading "5" (the value stored by
 * PhoneInput, without the +995 prefix). A "+…" value is a foreign number, never
 * this, though its digits may look alike.
 */
export function isValidGePhone(value: string | null | undefined): boolean {
  if (!value || value.startsWith("+")) return false;
  return /^5\d{8}$/.test(value.replace(/\D/g, ""));
}

/**
 * Whether a stored `whatsapp` value is a real, displayable number. Mirrors the
 * `has_whatsapp` derivation on the `public_properties`/`public_services` views
 * (a Georgian mobile by its digits, or `is_foreign_phone`) so the owner/admin
 * preview path — which reads the raw table, not the view — shows the WhatsApp
 * button under the same rule the public page uses.
 */
export function hasValidWhatsapp(value: string | null | undefined): boolean {
  if (!value) return false;
  return (
    /^(995)?5\d{8}$/.test(value.replace(/\D/g, "")) || isForeignPhone(value)
  );
}

/**
 * Normalize a stored phone (e.g. "+995599123456", "599123456", or legacy
 * garbage) down to the form PhoneInput holds, for seeding a field and for
 * matching two numbers. Drops a leading "995" country code and caps at 9 digits
 * so over-long legacy values stay editable rather than blank; a foreign "+…"
 * number is kept (C56).
 */
export function toLocalGePhone(value: string | null | undefined): string {
  if (!value) return "";
  if (value.startsWith("+")) return sanitizeGePhone(value);
  let d = value.replace(/\D/g, "");
  if (d.length > 9 && d.startsWith("995")) d = d.slice(3);
  return d.slice(0, 9);
}

/**
 * Georgian fixed lines: libphonenumber's GE fixed-line ranges (Tbilisi 32,
 * Bakuriani/Borjomi 367, Batumi 422, Kutaisi 431, …) plus the 790/791
 * fixed-wireless home phones. Never 70X VoIP, 800 toll-free or 9XX premium.
 */
const GE_LANDLINE =
  /^(?:(?:3(?:[256]\d|4[124-9]|7[0-4])|4(?:1\d|2[2-7]|3[1-79]|4[2-8]|7[239]|9[1-7]))\d{6}|79[01]\d{6})$/;

/**
 * A Georgian landline, 9 digits without +995. Taken only as a contact phone
 * (isValidGeContactPhone); the SMS sign-in form uses it just to say why it
 * refuses one (C56).
 */
export function isGeLandline(value: string | null | undefined): boolean {
  if (!value || value.startsWith("+")) return false;
  return GE_LANDLINE.test(value.replace(/\D/g, ""));
}

/**
 * A Georgian contact phone (C56): a mobile or a landline, 9 digits without
 * +995. A form checks its contact phone with isValidContactPhone, which also
 * takes a foreign number.
 */
export function isValidGeContactPhone(
  value: string | null | undefined,
): boolean {
  if (!value) return false;
  return isValidGePhone(value) || isGeLandline(value);
}

/**
 * The local digits: without +995/00995 and the trunk 0 of a 10-digit number
 * ("0322 12 34 56"), never truncated. A shorter value keeps its 0, so deleting
 * the 5 of "507 12 34 56" while typing leaves "07 12 34 56".
 */
function geLocalDigits(value: string): string {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("00995")) d = d.slice(5);
  else if (d.length > 9 && d.startsWith("995")) d = d.slice(3);
  return d.length === 10 && d.startsWith("0") ? d.slice(1) : d;
}

/**
 * What a phone field holds from typed, pasted or stored text: a Georgian
 * number's local digits (at most 9: "+995 …", "00995 …" and a trunk 0 are
 * dropped, so "0322 12 34 56" becomes "322123456"), or a foreign number as "+"
 * and at most 15 digits, also when typed as "00 …". A foreign number written
 * with its "+" or "00" is never cut down into a Georgian one (C56).
 */
export function sanitizeGePhone(value: string | null | undefined): string {
  if (!value) return "";
  // Text pasted from a contact card may open with a bracket or invisible marks.
  const text = value.replace(/^[^+\d]+/, "");
  const international = text.match(/^(?:\+|00)([\s\S]*)$/)?.[1];
  if (international === undefined) return geLocalDigits(text).slice(0, 9);
  const digits = international.replace(/\D/g, "");
  return digits.startsWith("995")
    ? geLocalDigits(digits.slice(3)).slice(0, 9)
    : `+${digits.slice(0, 15)}`;
}

/**
 * Local digits grouped for display, also while typing: Tbilisi (32) 2-3-2-2
 * "32 212 34 56", every other number 3-2-2-2 "599 12 34 56".
 */
export function groupGePhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  const first = d.startsWith("32") ? 2 : 3;
  return [d.slice(0, first), d.slice(first, 5), d.slice(5, 7), d.slice(7)]
    .filter(Boolean)
    .join(" ");
}

/**
 * "+995" + 9 digits of a stored phone that is a Georgian mobile or landline,
 * else null. Never truncates. Links are built with toDialE164 / toMobileE164.
 */
export function toGeContactE164(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const local = geLocalDigits(value);
  return isValidGeContactPhone(local) ? `+995${local}` : null;
}

// Foreign numbers (C56): any contact field may hold one, written with its
// country code. It is saved, called and opened in WhatsApp, never texted or
// signed in with. SQL public.is_foreign_phone holds the same pattern.

/** What people type between the digits of a number. */
const PHONE_SEPARATORS = /[\s().-]/g;

/**
 * "+" and 7 to 15 digits, not Georgia's +995, and not "+5" and 8 digits: the SMS
 * code drops the "+" and would text that as a Georgian mobile.
 */
export function isForeignPhone(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\+(?!995)(?!5\d{8}$)[1-9]\d{6,14}$/.test(
    value.replace(PHONE_SEPARATORS, ""),
  );
}

/** A field value that can take a message: a Georgian mobile or a foreign number. */
export function isValidPhone(value: string | null | undefined): boolean {
  return isForeignPhone(value) || isValidGePhone(value);
}

/**
 * A listing's or company's public contact phone: a Georgian mobile or landline,
 * or a foreign number.
 */
export function isValidContactPhone(value: string | null | undefined): boolean {
  return isForeignPhone(value) || isValidGeContactPhone(value);
}

/** What is saved for a non-empty field value: "+995" before Georgian digits. */
export function toStoredPhone(value: string): string {
  return value.startsWith("+") ? value : `+995${value}`;
}

/** The tel: target of a stored contact phone, else null. */
export function toDialE164(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return isForeignPhone(value)
    ? value.replace(PHONE_SEPARATORS, "")
    : toGeContactE164(value);
}

/**
 * The WhatsApp or job applicant's number of a stored value: a foreign number or
 * a Georgian mobile, never a Georgian landline.
 */
export function toMobileE164(value: unknown): string | null {
  const phone = toDialE164(value);
  return phone?.startsWith("+995") && !phone.startsWith("+9955") ? null : phone;
}

/** Georgian personal ID: exactly 11 digits. */
export function isValidPersonalId(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\d{11}$/.test(value.replace(/\D/g, ""));
}

/**
 * A Georgian cadastral code (e.g. "01.10.05.123"): digits and dots only, with
 * at least one dot and at least one digit.
 */
export function isValidCadastralCode(
  value: string | null | undefined,
): boolean {
  if (!value) return false;
  return /^[0-9.]+$/.test(value) && value.includes(".") && /\d/.test(value);
}

/** Keep only digits and dots while typing a cadastral code (e.g. "01.10.05.123"). */
export function sanitizeCadastralCode(raw: string): string {
  return raw.replace(/[^0-9.]/g, "");
}
