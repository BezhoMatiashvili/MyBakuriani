"use client";
import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  ChangeEvent,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Globe } from "lucide-react";
import { groupGePhone, sanitizeGePhone } from "@/lib/utils/number";
import {
  PHONE_COUNTRIES,
  dialCode,
  nationalDigits,
  phoneCountry,
  withCountry,
} from "@/lib/utils/phone-countries";

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  id?: string;
  autoComplete?: string;
  /**
   * A listing's or company's contact number, which may also be a landline
   * (C56): the placeholder gives a landline example, and the caller checks the
   * number with isValidContactPhone and passes the error. Never on a
   * WhatsApp, profile or sign-in field.
   */
  allowLandline?: boolean;
  /** For a column too narrow for the landline example. */
  placeholder?: string;
  /**
   * The caller refuses a foreign number (sign-in, a cleaning service), so the
   * code box stays a fixed +995, with no country picker (C56).
   */
  georgianOnly?: boolean;
}

const GE = "GE";

/** Typed or pasted text that carries its own country code. */
const INTERNATIONAL = /^[^+\d]*(?:\+|00)/;

const optionCache = new Map<string, { iso: string; label: string }[]>();

/**
 * Every country as "Name (+code)" in the page's language, Georgia first.
 * Georgian names come from the table (Chrome has no Georgian locale data);
 * Georgian script sorts in alphabet order without a "ka" collator.
 */
function countryOptions(locale: string) {
  let options = optionCache.get(locale);
  if (!options) {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    const collator = new Intl.Collator(locale);
    options = PHONE_COUNTRIES.map(([iso, code, ka]) => ({
      iso,
      label: `${locale === "ka" ? ka : (names.of(iso) ?? iso)} (+${code})`,
    })).sort((a, b) =>
      a.iso === GE ? -1 : b.iso === GE ? 1 : collator.compare(a.label, b.label),
    );
    optionCache.set(locale, options);
  }
  return options;
}

const noSubscribe = () => () => {};

export default function PhoneInput({
  value,
  onChange,
  error,
  id,
  autoComplete,
  allowLandline,
  placeholder = allowLandline ? "5XX XX XX XX / 32 2XX XX XX" : "5XX XX XX XX",
  georgianOnly,
}: PhoneInputProps) {
  const t = useTranslations("Shared");
  const locale = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  // Country names differ between the server's and the browser's ICU data, so
  // the full list is only rendered in the browser (else a hydration mismatch).
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  // The country picked for an empty field; once a number is typed, it decides.
  const [picked, setPicked] = useState(GE);
  const foreign = value.startsWith("+");
  // null: "+…" whose code matches no country yet, shown as typed.
  const country = georgianOnly
    ? foreign
      ? null
      : GE
    : foreign
      ? phoneCountry(value, picked)
      : value
        ? GE
        : picked;
  const code = country ? dialCode(country) : undefined;
  const shown =
    country === GE
      ? groupGePhone(value.replace(/\D/g, "").slice(0, 9))
      : country
        ? nationalDigits(value, country)
        : value;

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const text = e.target.value;
      // A pasted or autofilled "+995 5XX …", "00995 …" or "0322 …" keeps the
      // local number, not "9955XXXXX"; any other "+…" number keeps its own
      // code, whatever country is picked.
      const next =
        country && country !== GE && !INTERNATIONAL.test(text)
          ? withCountry(country, text)
          : sanitizeGePhone(text);
      // Clearing the number keeps its country for the next one.
      if (!next && country) setPicked(country);
      onChange(next);
    },
    [country, onChange],
  );

  const handlePick = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      const iso = e.target.value;
      setPicked(iso);
      // The digits already typed stay, under the new country's code.
      const digits = country ? shown.replace(/\D/g, "") : "";
      onChange(iso === GE ? sanitizeGePhone(digits) : withCountry(iso, digits));
      inputRef.current?.focus();
    },
    [country, shown, onChange],
  );

  return (
    <div className="space-y-1.5">
      <div
        className={`flex h-[52px] md:h-[50px] items-center overflow-hidden rounded-xl border bg-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#DBEAFE] ${error ? "border-[#EF4444] focus-within:ring-[#EF4444]/20" : "border-[#E2E8F0]"}`}
      >
        {georgianOnly ? (
          !foreign && (
            <span className="flex shrink-0 items-center gap-1.5 border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 md:px-4 py-3 text-sm font-bold text-[#94A3B8]">
              <span>+995</span>
            </span>
          )
        ) : (
          <div className="relative flex shrink-0 items-center gap-1 self-stretch border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 md:px-4 text-sm font-bold text-[#64748B] transition-colors hover:bg-[#F1F5F9]">
            {code ? (
              <span>+{code}</span>
            ) : (
              <Globe className="h-4 w-4" aria-hidden="true" />
            )}
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <select
              aria-label={t("countryCode")}
              value={country ?? ""}
              onChange={handlePick}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {!country && <option value="">+</option>}
              {mounted
                ? countryOptions(locale).map((option) => (
                    <option key={option.iso} value={option.iso}>
                      {option.label}
                    </option>
                  ))
                : country && <option value={country}>+{code}</option>}
            </select>
          </div>
        )}
        <input
          ref={inputRef}
          id={id}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          type="tel"
          // "tel", not "numeric": the numeric keypad has no "+".
          inputMode="tel"
          value={shown}
          onChange={handleChange}
          placeholder={country === GE ? placeholder : undefined}
          className="w-full bg-transparent px-4 py-3 text-sm font-bold outline-none placeholder:font-medium placeholder:text-[#94A3B8]/50"
        />
      </div>
      {error && <p className="text-xs text-[#EF4444]">{error}</p>}
    </div>
  );
}
