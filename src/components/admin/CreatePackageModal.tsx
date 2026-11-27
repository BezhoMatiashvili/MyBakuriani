"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  MEMBERSHIP_PRICE_TIERS,
  MEMBERSHIP_SEASONS,
  SEASON_BOUNDS,
  type MembershipPriceTier,
  type MembershipSeason,
} from "@/lib/membership/plans";
import { toast } from "sonner";
import DateField from "@/components/shared/DateField";
import Modal from "@/components/shared/Modal";
import NumberField from "@/components/shared/NumberField";
import { parseMoney } from "@/lib/finance/money";

export type PackageCategory =
  | "sms"
  | "vip"
  | "verification"
  | "ad"
  | "subscription";

export interface EditPackage {
  id: string;
  category: PackageCategory;
  name: string;
  label: string | null;
  description: string | null;
  amount_gel: number;
  meta: Record<string, unknown> | null;
}

interface CreatePackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: PackageCategory;
  categoryLabel: string;
  onCreated: () => void;
  // When provided, the modal edits this package (PATCH) instead of creating one.
  editPackage?: EditPackage | null;
}

const VIP_TIER_VALUES = ["super", "standard", "discount"] as const;

export default function CreatePackageModal({
  isOpen,
  onClose,
  category,
  categoryLabel,
  onCreated,
  editPackage,
}: CreatePackageModalProps) {
  const t = useTranslations("AdminShared.createPackage");
  const tAdmin = useTranslations("AdminShared");
  const tShared = useTranslations("DashboardShared");

  const isEdit = Boolean(editPackage);
  // In edit mode the category is fixed to the package's own category.
  const effectiveCategory = editPackage?.category ?? category;

  const vipTiers = useMemo(
    () =>
      VIP_TIER_VALUES.map((value) => ({
        value,
        label: t(`vipTiers.${value}`),
      })),
    [t],
  );

  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  // Text, not a number: Number("1.") is 1, which would turn "1.5" into 15.
  const [price, setPrice] = useState("");
  const [smsCount, setSmsCount] = useState<number | "">("");
  const [durationHours, setDurationHours] = useState<number | "">(24);
  const [vipTier, setVipTier] = useState<string>("standard");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [season, setSeason] = useState<MembershipSeason>("summer");
  const [priceTier, setPriceTier] =
    useState<MembershipPriceTier>("standard");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editPackage) {
      const meta = (editPackage.meta ?? {}) as Record<string, unknown>;
      setName(editPackage.name ?? "");
      setLabel(editPackage.label ?? "");
      setDescription(editPackage.description ?? "");
      setPrice(
        typeof editPackage.amount_gel === "number"
          ? String(editPackage.amount_gel)
          : "",
      );
      setSmsCount(
        typeof meta.sms_count === "number" ? (meta.sms_count as number) : "",
      );
      setDurationHours(
        typeof meta.duration_hours === "number"
          ? (meta.duration_hours as number)
          : 24,
      );
      setVipTier(
        typeof meta.tier === "string" ? (meta.tier as string) : "standard",
      );
      setValidFrom(
        typeof meta.valid_from === "string" ? (meta.valid_from as string) : "",
      );
      setValidTo(
        typeof meta.valid_to === "string" ? (meta.valid_to as string) : "",
      );
      setSeason(meta.season === "winter" ? "winter" : "summer");
      setPriceTier(
        meta.price_tier === "fb_group_vip" ? "fb_group_vip" : "standard",
      );
    } else {
      setName("");
      setLabel("");
      setDescription("");
      setPrice("");
      setSmsCount("");
      setDurationHours(24);
      setVipTier("standard");
      setValidFrom("");
      setValidTo("");
      setSeason("summer");
      setPriceTier("standard");
    }
  }, [isOpen, editPackage]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t("nameRequired"));
      return;
    }
    const amount = parseMoney(price);
    if (amount === null) {
      toast.error(t("priceRequired"));
      return;
    }
    if (
      effectiveCategory === "sms" &&
      (smsCount === "" || Number(smsCount) <= 0)
    ) {
      toast.error(t("smsRequired"));
      return;
    }
    if (
      effectiveCategory === "vip" &&
      (durationHours === "" || Number(durationHours) <= 0)
    ) {
      toast.error(t("vipDurationRequired"));
      return;
    }
    const isRenterMembership =
      effectiveCategory === "subscription" &&
      (editPackage?.meta?.subscription_scope === "renter" || !editPackage);
    if (effectiveCategory === "subscription" && !isRenterMembership) {
      if (!validFrom || !validTo) {
        toast.error(t("periodRequired"));
        return;
      }
      // ISO YYYY-MM-DD strings compare correctly as strings
      if (validFrom >= validTo) {
        toast.error(t("periodInvalid"));
        return;
      }
    }

    // Preserve every metadata field we do not explicitly manage in this form.
    const meta: Record<string, unknown> = { ...(editPackage?.meta ?? {}) };
    if (effectiveCategory === "sms") {
      meta.sms_count = Number(smsCount);
    } else if (effectiveCategory === "vip") {
      meta.duration_hours = Number(durationHours);
      meta.tier = vipTier;
    } else if (effectiveCategory === "subscription" && isRenterMembership) {
      // 2026 price list: summer Apr 1 – Oct 31 / winter Nov 1 – Mar 31, and a
      // Facebook-group VIP rate vs the standard one (lib/membership/plans).
      const bounds = SEASON_BOUNDS[season];
      meta.subscription_scope = "renter";
      meta.billing_period = "seasonal";
      meta.season = season;
      meta.price_tier = priceTier;
      meta.season_start_month = bounds.start[0];
      meta.season_start_day = bounds.start[1];
      meta.season_end_month = bounds.end[0];
      meta.season_end_day = bounds.end[1];
      delete meta.duration_months;
      delete meta.valid_from;
      delete meta.valid_to;
    } else if (effectiveCategory === "subscription") {
      // Validity period the buyer receives (read by purchase_package RPC)
      meta.valid_from = validFrom;
      meta.valid_to = validTo;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/pricing-packages", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                id: editPackage!.id,
                name: name.trim(),
                label: label.trim() || null,
                description: description.trim() || null,
                amount_gel: amount,
                meta,
              }
            : {
                category: effectiveCategory,
                name: name.trim(),
                label: label.trim() || null,
                description: description.trim() || null,
                amount_gel: amount,
                meta,
              },
        ),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        code?: string;
      } | null;
      if (!res.ok) {
        const code = payload?.code;
        toast.error(
          code && tAdmin.has(`apiErrors.${code}`)
            ? tAdmin(`apiErrors.${code}`)
            : (payload?.error ??
                (isEdit ? t("updateFailed") : tAdmin("createFailed"))),
        );
        return;
      }
      toast.success(isEdit ? t("packageUpdated") : t("packageAdded"));
      onCreated();
      onClose();
    } catch {
      toast.error(isEdit ? t("updateFailed") : tAdmin("createFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(isEdit ? "editTitle" : "title", { label: categoryLabel })}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-[12px] font-bold text-[#0F172A]">
            {t("name")} <span className="text-[#DC2626]">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("namePlaceholder")}
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:border-[#2563EB]"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-bold text-[#0F172A]">
            {t("shortLabel")}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t("labelPlaceholder")}
            className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-bold text-[#0F172A]">
            {t("description")}
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder={t("descriptionPlaceholder")}
            className="w-full resize-none rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-bold text-[#0F172A]">
            {t("price")} <span className="text-[#DC2626]">*</span>
          </label>
          <NumberField
            value={price}
            onChange={setPrice}
            min={0}
            max={100000}
            decimals={2}
            commaDecimal
            suffix="₾"
            placeholder="0"
          />
        </div>

        {effectiveCategory === "sms" ? (
          <div className="space-y-1.5">
            <label className="text-[12px] font-bold text-[#0F172A]">
              {t("smsCount")} <span className="text-[#DC2626]">*</span>
            </label>
            <NumberField
              value={smsCount === "" ? "" : String(smsCount)}
              onChange={(v) => setSmsCount(v === "" ? "" : Number(v))}
              integer
              min={1}
              max={10000}
              placeholder={t("smsPlaceholder")}
            />
          </div>
        ) : null}

        {effectiveCategory === "subscription" &&
        (editPackage?.meta?.subscription_scope === "renter" || !editPackage) ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="membership-season"
                  className="text-[12px] font-bold text-[#0F172A]"
                >
                  {t("membershipSeason")}
                </label>
                <select
                  id="membership-season"
                  value={season}
                  onChange={(e) => setSeason(e.target.value as MembershipSeason)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  {MEMBERSHIP_SEASONS.map((value) => (
                    <option key={value} value={value}>
                      {t(`membershipSeasons.${value}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="membership-tier"
                  className="text-[12px] font-bold text-[#0F172A]"
                >
                  {t("membershipTier")}
                </label>
                <select
                  id="membership-tier"
                  value={priceTier}
                  onChange={(e) =>
                    setPriceTier(e.target.value as MembershipPriceTier)
                  }
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  {MEMBERSHIP_PRICE_TIERS.map((value) => (
                    <option key={value} value={value}>
                      {t(`membershipTiers.${value}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5 text-sm font-semibold text-[#1D4ED8]">
              {t("seasonalMembership")}
            </p>
          </div>
        ) : effectiveCategory === "subscription" ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#0F172A]">
                {t("validFrom")} <span className="text-[#DC2626]">*</span>
              </label>
              <DateField
                value={validFrom}
                onChange={setValidFrom}
                className="h-[42px]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#0F172A]">
                {t("validTo")} <span className="text-[#DC2626]">*</span>
              </label>
              <DateField
                value={validTo}
                min={validFrom || undefined}
                onChange={setValidTo}
                className="h-[42px]"
              />
            </div>
          </div>
        ) : null}

        {effectiveCategory === "vip" ? (
          <>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#0F172A]">
                {t("durationHours")} <span className="text-[#DC2626]">*</span>
              </label>
              <NumberField
                value={durationHours === "" ? "" : String(durationHours)}
                onChange={(v) => setDurationHours(v === "" ? "" : Number(v))}
                integer
                min={1}
                max={8760}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#0F172A]">
                {t("vipType")}
              </label>
              <select
                value={vipTier}
                onChange={(e) => setVipTier(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:border-[#2563EB]"
              >
                {vipTiers.map((tier) => (
                  <option key={tier.value} value={tier.value}>
                    {tier.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-bold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            {tShared("cancel")}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E40AF] disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEdit ? t("saving") : t("creating")}
              </>
            ) : isEdit ? (
              t("save")
            ) : (
              t("create")
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
