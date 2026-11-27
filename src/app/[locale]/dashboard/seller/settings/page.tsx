"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, MessageCircle, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import PhoneInput from "@/components/forms/PhoneInput";
import {
  isValidPhone,
  toLocalGePhone,
  toStoredPhone,
} from "@/lib/utils/number";
import { updateSelfServiceProfile } from "@/lib/self-service/client";
import ChangePasswordCard from "@/components/auth/ChangePasswordCard";

type ProfileType = "ფიზიკური პირი" | "იურიდიული პირი";

interface NotifPrefs {
  newLead: boolean;
  addToFavorites: boolean;
  dailyReport: boolean;
}

export default function SellerSettingsPage() {
  const { user } = useAuth();
  const supabase = createClient();
  const tShared = useTranslations("DashboardShared");
  const tCreate = useTranslations("CreateShared");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const [profileType, setProfileType] = useState<ProfileType>("ფიზიკური პირი");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [personalId, setPersonalId] = useState("");
  const [whatsapp, setWhatsapp] = useState(true);

  const [prefs, setPrefs] = useState<NotifPrefs>({
    newLead: true,
    addToFavorites: true,
    dailyReport: true,
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name, phone, profile_type, personal_id, whatsapp_enabled, notification_prefs")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name ?? "");
          setPhone(toLocalGePhone(data.phone));
          setProfileType(data.profile_type === "company" ? "იურიდიული პირი" : "ფიზიკური პირი");
          setPersonalId(data.personal_id ?? "");
          setWhatsapp(data.whatsapp_enabled ?? true);
          const savedPrefs = data.notification_prefs as Record<string, unknown> | null;
          setPrefs({
            newLead: typeof savedPrefs?.new_request === "boolean" ? savedPrefs.new_request : true,
            addToFavorites: typeof savedPrefs?.add_favorite === "boolean" ? savedPrefs.add_favorite : true,
            dailyReport: typeof savedPrefs?.monthly_report === "boolean" ? savedPrefs.monthly_report : true,
          });
        }
        setLoading(false);
      });
  }, [user, supabase]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (phone && !isValidPhone(phone)) return;
    setSaving(true);
    setSaved(false);
    setReviewError("");
    let error: Error | null = null;
    try {
      await updateSelfServiceProfile({
        display_name: displayName,
        phone: phone ? toStoredPhone(phone) : null,
        profile_type: profileType === "იურიდიული პირი" ? "company" : "personal",
        personal_id: personalId || null,
        whatsapp_enabled: whatsapp,
      });
    } catch (cause) {
      error = cause instanceof Error ? cause : new Error("submit_failed");
    }
    setSaving(false);
    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setReviewError(tCreate("contentChange.failed"));
    }
  }

  async function savePreference(key: keyof NotifPrefs, value: boolean) {
    const previous = prefs;
    const next = { ...previous, [key]: value };
    setPrefs(next);
    try {
      await updateSelfServiceProfile({
        notification_prefs: {
          new_request: next.newLead,
          add_favorite: next.addToFavorites,
          monthly_report: next.dailyReport,
        },
      });
    } catch {
      setPrefs(previous);
      setReviewError(tCreate("contentChange.failed"));
    }
  }

  function Toggle({
    checked,
    onChange,
    color = "#2563EB",
  }: {
    checked: boolean;
    onChange: (v: boolean) => void;
    color?: string;
  }) {
    return (
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        tone={color === "#16A34A" ? "whatsapp" : "primary"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-end gap-3"
      >
        <SettingsIcon className="mb-1 h-6 w-6 text-[#64748B]" />
        <div>
          <h1 className="text-[28px] font-black leading-[38px] text-[#0F172A]">
            პარამეტრები
          </h1>
          <p className="mt-1 text-sm font-medium text-[#64748B]">
            პროფილის დეტალები და ნოტიფიკაციების კონტროლი.
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSave}
          className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]"
        >
          <h2 className="text-[15px] font-black text-[#0F172A]">
            პროფილის ტიპი და დეტალები
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                პროფილის ტიპი
              </label>
              <select
                value={profileType}
                onChange={(e) => setProfileType(e.target.value as ProfileType)}
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/10"
              >
                <option>ფიზიკური პირი</option>
                <option>იურიდიული პირი</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                სახელი / კომპანია
              </label>
              {loading ? (
                <Skeleton className="h-11 w-full rounded-xl" />
              ) : (
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/10"
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                საკონტაქტო ნომერი (საჯარო)
              </label>
              {loading ? (
                <Skeleton className="h-11 w-full rounded-xl" />
              ) : (
                <PhoneInput
                  value={phone}
                  onChange={setPhone}
                  error={
                    phone && !isValidPhone(phone)
                      ? tShared("invalidPhone")
                      : null
                  }
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                პირადი ნომერი (არასავალდებულო)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={personalId}
                onChange={(e) =>
                  setPersonalId(e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                placeholder="01008060403"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-[13px] font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/10"
              />
            </div>

            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                whatsapp
                  ? "border-[#DCFCE7] bg-[#F0FDF4]"
                  : "border-[#E2E8F0] bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    whatsapp
                      ? "bg-[#DCFCE7] text-[#16A34A]"
                      : "bg-[#F1F5F9] text-[#94A3B8]"
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                </span>
                <span className="text-[12px] font-bold uppercase tracking-wide text-[#0F172A]">
                  WhatsApp ნომერი
                </span>
              </div>
              <Toggle
                checked={whatsapp}
                onChange={setWhatsapp}
                color="#16A34A"
              />
            </div>

            <button
              type="submit"
              disabled={saving || (!!phone && !isValidPhone(phone))}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-3 text-[13px] font-bold text-white shadow-[0_6px_14px_-4px_rgba(15,23,42,0.3)] hover:bg-[#1E293B] disabled:opacity-60"
            >
              {saved && <Check className="h-4 w-4" />}
              {saving ? "შენახვა..." : saved ? "შენახულია" : "შენახვა"}
            </button>
          </div>
          {saved && (
            <p className="mt-3 text-[13px] font-medium text-[#0F8F60]">
              {tShared("saved")}
            </p>
          )}
          {reviewError && (
            <p className="mt-3 text-[13px] font-medium text-[#DC2626]">
              {reviewError}
            </p>
          )}
        </motion.form>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]"
        >
          <h2 className="text-[15px] font-black text-[#0F172A]">
            შეტყობინებების მართვა
          </h2>

          <div className="mt-5 space-y-3">
            {[
              {
                key: "newLead" as const,
                title: "ახალი მოთხოვნა",
                sub: "ვებ-შეტყობინება და SMS (კრედიტში)",
              },
              {
                key: "addToFavorites" as const,
                title: "რჩეულებში დამატება",
                sub: "მხოლოდ ვებ-შეტყობინება",
              },
              {
                key: "dailyReport" as const,
                title: "ყოველდღიური რეპორტი",
                sub: "მხოლოდ ელ-ფოსტა",
              },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between rounded-xl border border-[#EEF1F4] bg-white px-4 py-3.5"
              >
                <div>
                  <p className="text-[13px] font-black text-[#0F172A]">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">
                    {row.sub}
                  </p>
                </div>
                <Toggle
                  checked={prefs[row.key]}
                  onChange={(v) => void savePreference(row.key, v)}
                />
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <ChangePasswordCard />
    </div>
  );
}
