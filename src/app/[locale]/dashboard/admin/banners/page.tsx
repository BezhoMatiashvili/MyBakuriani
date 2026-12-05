"use client";

import {
  ChangeEvent,
  FormEvent,
  MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/utils/format";
import { AdminSearchInput } from "@/components/admin/AdminSearchInput";
import MediaUploader, {
  type MediaValue,
} from "@/components/forms/MediaUploader";
import DateTimeField from "@/components/shared/DateTimeField";
import NumberField from "@/components/shared/NumberField";
import {
  BANNER_TONE_STYLES,
  BANNER_TONES,
  type BannerTone,
  type LandingBanner,
} from "@/lib/banners";
import BannerLivePreview from "@/components/admin/BannerLivePreview";
import {
  landingBannerToCreative,
  type BannerCreative,
} from "@/lib/banner-creative";
import {
  BANNER_PLACEMENTS,
  getPlacementSpec,
  placementRequiresMedia,
  selectLiveCreatives,
  slotHolder,
  slotState,
  type BannerPlacement,
  type BannerSurface,
  type SlotState,
} from "@/lib/banner-placements";
import { tbilisiDateTimeOf } from "@/lib/admin-statuses";
import {
  enabledBannerCreatives,
  useEnabledCreatives,
} from "@/components/admin/useEnabledCreatives";
import {
  ctrPercent,
  type BannerAnalytics,
  type BannerCounts,
} from "@/lib/banner-analytics";

const SURFACE_ORDER: BannerSurface[] = [
  "site",
  "home",
  "listing",
  "detail",
  "blog",
];

type FormState = {
  id: string | null;
  placement: BannerPlacement;
  title: string;
  body: string;
  cta_label: string;
  cta_href: string;
  image_url: string;
  video_url: string;
  video_poster_url: string;
  tone: BannerTone;
  active: boolean;
  start_at: string;
  end_at: string;
  sort_order: number;
};

const EMPTY_FORM: FormState = {
  id: null,
  placement: "home_top_strip",
  title: "",
  body: "",
  cta_label: "",
  cta_href: "",
  image_url: "",
  video_url: "",
  video_poster_url: "",
  tone: "orange",
  active: true,
  start_at: "",
  end_at: "",
  sort_order: 0,
};

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export default function AdminBannersPage() {
  const t = useTranslations("AdminBanners");
  const tShared = useTranslations("AdminShared");
  const tDash = useTranslations("DashboardShared");
  const [loading, setLoading] = useState(true);
  const [banners, setBanners] = useState<LandingBanner[]>([]);
  // Last-30-day counts per banner id (C46); null until loaded, and a banner
  // missing from a loaded map had none.
  const [metrics, setMetrics] = useState<Map<string, BannerCounts> | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  // The opened banner's saved media: MediaUploader never deletes these (the
  // edit may be cancelled); the PATCH route removes a replaced one (C5).
  const [savedMedia, setSavedMedia] = useState<string[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Paid ads share the placements and outrank editorial banners in a
  // single-creative slot, so the row state needs them too.
  const otherAds = useEnabledCreatives("ad");
  const live = useMemo(
    () =>
      selectLiveCreatives(
        [...enabledBannerCreatives(banners), ...otherAds],
        Date.now(),
      ),
    [banners, otherAds],
  );

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/banners", { cache: "no-store" });
    const payload = await res.json();
    if (!res.ok) {
      toast.error(payload.error ?? tShared("loadFailed"));
      setBanners([]);
    } else {
      setBanners(payload.banners as LandingBanner[]);
    }
    setLoading(false);
  }, [tShared]);

  useEffect(() => {
    load();
  }, [load]);

  // Decorative on this page: a failure just leaves the counts out.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/banner-analytics?source=banner", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { analytics?: BannerAnalytics } | null) => {
        if (cancelled || !payload?.analytics) return;
        setMetrics(
          new Map(payload.analytics.creatives.map((c) => [c.id, c])),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const filteredBanners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return banners;
    return banners.filter(
      (b) =>
        b.id.toLowerCase().includes(q) || b.title.toLowerCase().includes(q),
    );
  }, [banners, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, LandingBanner[]>();
    for (const spec of BANNER_PLACEMENTS) map.set(spec.id, []);
    for (const b of filteredBanners) {
      // A row whose placement isn't in the registry is simply not listed under
      // any section rather than crashing the page.
      map.get(b.placement)?.push(b);
    }
    return map;
  }, [filteredBanners]);

  function openCreate(placement: BannerPlacement) {
    const spec = BANNER_PLACEMENTS.find((p) => p.id === placement);
    setForm({
      ...EMPTY_FORM,
      placement,
      tone: spec?.renderStyle === "promo-card" ? "amber" : "orange",
    });
    setSavedMedia([]);
    setError("");
    setOpen(true);
  }

  function openEdit(b: LandingBanner) {
    setForm({
      id: b.id,
      placement: b.placement as BannerPlacement,
      title: b.title,
      body: b.body ?? "",
      cta_label: b.cta_label ?? "",
      cta_href: b.cta_href ?? "",
      image_url: b.image_url ?? "",
      video_url: b.video_url ?? "",
      video_poster_url: b.video_poster_url ?? "",
      tone: b.tone,
      active: b.active,
      start_at: toLocalInput(b.start_at),
      end_at: toLocalInput(b.end_at),
      sort_order: b.sort_order,
    });
    setSavedMedia(
      [b.image_url, b.video_url, b.video_poster_url].filter(
        (url): url is string => !!url,
      ),
    );
    setError("");
    setOpen(true);
  }

  // Built with the same adapter the public renderer consumes, so the preview
  // cannot show something the site wouldn't.
  const previewCreative = useMemo(() => {
    if (!form.title.trim()) return null;
    return landingBannerToCreative({
      id: form.id ?? "preview",
      placement: form.placement,
      title: form.title,
      body: form.body || null,
      cta_label: form.cta_label || null,
      cta_href: form.cta_href || null,
      image_url: form.image_url || null,
      video_url: form.video_url || null,
      video_poster_url: form.video_poster_url || null,
      tone: form.tone,
      sort_order: form.sort_order,
      start_at: null,
      end_at: null,
    });
  }, [form]);

  const mediaValue: MediaValue = form.video_url
    ? { url: form.video_url, type: "video" }
    : form.image_url
      ? { url: form.image_url, type: "image" }
      : null;

  function handleMediaChange(v: MediaValue) {
    if (!v) {
      setForm((p) => ({
        ...p,
        image_url: "",
        video_url: "",
        video_poster_url: "",
      }));
      return;
    }
    if (v.type === "video") {
      setForm((p) => ({ ...p, video_url: v.url, image_url: "" }));
    } else {
      setForm((p) => ({
        ...p,
        image_url: v.url,
        video_url: "",
        video_poster_url: "",
      }));
    }
  }

  function handlePosterChange(url: string | null) {
    setForm((p) => ({ ...p, video_poster_url: url ?? "" }));
  }

  function close() {
    setOpen(false);
    setError("");
  }

  function onField(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value, type } = e.target;
    const next =
      type === "checkbox"
        ? (e.target as HTMLInputElement).checked
        : type === "number"
          ? Number(value)
          : value;
    setForm((p) => ({ ...p, [name]: next }));
  }

  function stop(e: MouseEvent<HTMLDivElement>) {
    e.stopPropagation();
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError(t("titleRequired"));
      return;
    }
    if (form.cta_label.trim() && !form.cta_href.trim()) {
      setError(t("ctaUrlRequired"));
      return;
    }
    // The site skips a leaderboard / sidebar / in-grid banner without media,
    // so saving one would only look like it worked.
    if (
      placementRequiresMedia(form.placement) &&
      !form.image_url.trim() &&
      !form.video_url.trim()
    ) {
      setError(t("mediaRequired"));
      return;
    }
    if (
      form.start_at &&
      form.end_at &&
      new Date(form.end_at) < new Date(form.start_at)
    ) {
      setError(t("endBeforeStart"));
      return;
    }

    setSubmitting(true);
    const payload = {
      placement: form.placement,
      title: form.title.trim(),
      body: form.body.trim() || null,
      cta_label: form.cta_label.trim() || null,
      cta_href: form.cta_href.trim() || null,
      image_url: form.image_url.trim() || null,
      video_url: form.video_url.trim() || null,
      video_poster_url: form.video_poster_url.trim() || null,
      tone: form.tone,
      active: form.active,
      start_at: fromLocalInput(form.start_at),
      end_at: fromLocalInput(form.end_at),
      sort_order: form.sort_order,
    };

    try {
      const res = await fetch(
        form.id ? `/api/admin/banners/${form.id}` : "/api/admin/banners",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "timeout") throw new Error(t("saveTimeout"));
        if (data.code === "media_required") {
          throw new Error(t("mediaRequired"));
        }
        throw new Error(data.error ?? tShared("saveFailed"));
      }
      toast.success(form.id ? t("updated") : t("created"));
      setOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : tShared("error"));
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(b: LandingBanner) {
    const res = await fetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ active: !b.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? tShared("changeFailed"));
      return;
    }
    toast.success(b.active ? t("disabled") : t("enabled"));
    await load();
  }

  async function remove(b: LandingBanner) {
    if (!confirm(t("deleteConfirm", { title: b.title }))) return;
    const res = await fetch(`/api/admin/banners/${b.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error ?? tShared("deleteFailed"));
      return;
    }
    toast.success(t("deleted"));
    await load();
  }

  return (
    <div className="relative h-full w-full overflow-x-auto">
      <div className="flex min-h-full flex-col gap-6 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-2">
          <div className="space-y-2">
            <h1 className="text-[32px] font-black leading-8 tracking-[-0.8px] text-[#0F172A]">
              {t("title")}
            </h1>
            <p className="text-[14px] font-medium leading-[21px] text-[#64748B]">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("searchPlaceholder")}
        />

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[160px] w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          BANNER_PLACEMENTS.map((spec) => (
            <section key={spec.id} className="space-y-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-[20px] font-black leading-7 text-[#1E293B]">
                    {tShared(`placements.${spec.id}`)}
                  </h2>
                  <p className="text-[12px] font-medium leading-[18px] text-[#94A3B8]">
                    {tShared(`placementGroups.${spec.surface}`)}
                    {spec.aspect !== "—" ? ` · ${spec.aspect}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreate(spec.id)}
                  className="inline-flex h-[44px] min-h-[44px] items-center gap-2 rounded-xl bg-[#0F172A] px-4 text-[13px] font-bold text-white shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.1)]"
                >
                  <Plus className="h-[13px] w-[13px]" strokeWidth={2.8} />
                  {t("add")}
                </button>
              </div>

              {(grouped.get(spec.id) ?? []).length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white py-10 text-center text-sm font-medium text-[#94A3B8]">
                  {search.trim() ? t("searchEmpty") : t("empty")}
                </div>
              ) : (
                <div className="space-y-3">
                  {(grouped.get(spec.id) ?? []).map((b) => (
                    <BannerRow
                      key={b.id}
                      banner={b}
                      live={live}
                      metrics={
                        metrics
                          ? (metrics.get(b.id) ?? NO_COUNTS)
                          : null
                      }
                      onEdit={() => openEdit(b)}
                      onToggle={() => toggleActive(b)}
                      onDelete={() => remove(b)}
                    />
                  ))}
                </div>
              )}
            </section>
          ))
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px] sm:p-6"
          onClick={close}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90dvh] w-full max-w-[640px] overflow-y-auto rounded-[32px] bg-white p-6 shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] sm:p-10 lg:max-h-[calc(100vh-2rem)]"
            onClick={stop}
          >
            <div className="flex items-start justify-between gap-4 pb-6">
              <div className="space-y-1">
                <h2 className="text-2xl font-black leading-7 tracking-[-0.6px] text-[#1E293B]">
                  {form.id ? t("editTitle") : t("newTitle")}
                </h2>
                <p className="text-xs font-medium leading-[18px] text-[#64748B]">
                  {tShared(`placements.${form.placement}`)}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="inline-flex h-10 min-h-[44px] w-10 items-center justify-center rounded-full border border-[#F1F5F9] bg-[#F8FAFC] text-[#64748B]"
                aria-label={tShared("close")}
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <form className="space-y-5" onSubmit={submit}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label={tShared("placement")}>
                  <select
                    name="placement"
                    value={form.placement}
                    onChange={onField}
                    className={selectCls}
                  >
                    {SURFACE_ORDER.map((surface) => {
                      const options = BANNER_PLACEMENTS.filter(
                        (spec) => spec.surface === surface,
                      );
                      if (options.length === 0) return null;
                      return (
                        <optgroup
                          key={surface}
                          label={tShared(`placementGroups.${surface}`)}
                        >
                          {options.map((spec) => (
                            <option key={spec.id} value={spec.id}>
                              {tShared(`placements.${spec.id}`)}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                  {getPlacementSpec(form.placement)?.description && (
                    <p className="pl-1 text-[11px] font-medium leading-[15px] text-[#94A3B8]">
                      {getPlacementSpec(form.placement)!.description}
                    </p>
                  )}
                </Field>
                <Field label={t("color")}>
                  <select
                    name="tone"
                    value={form.tone}
                    onChange={onField}
                    className={selectCls}
                  >
                    {BANNER_TONES.map((tone) => (
                      <option key={tone} value={tone}>
                        {t(`tones.${tone}`)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label={t("bannerTitle")}>
                <input
                  name="title"
                  value={form.title}
                  onChange={onField}
                  className={inputCls}
                  placeholder={t("titlePlaceholder")}
                />
              </Field>

              <Field label={t("bodyOptional")}>
                <textarea
                  name="body"
                  value={form.body}
                  onChange={onField}
                  rows={3}
                  className={`${inputCls} h-auto min-h-[80px] resize-none py-3`}
                  placeholder={t("bodyPlaceholder")}
                />
              </Field>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label={t("ctaText")}>
                  <input
                    name="cta_label"
                    value={form.cta_label}
                    onChange={onField}
                    className={inputCls}
                    placeholder={t("ctaTextPlaceholder")}
                  />
                </Field>
                <Field label={t("ctaUrl")}>
                  <input
                    name="cta_href"
                    value={form.cta_href}
                    onChange={onField}
                    className={inputCls}
                    placeholder={t("ctaUrlPlaceholder")}
                  />
                </Field>
              </div>

              <MediaUploader
                value={mediaValue}
                onChange={handleMediaChange}
                kind="banner"
                poster={form.video_poster_url || null}
                onPosterChange={handlePosterChange}
                keepUrls={savedMedia}
              />

              <BannerLivePreview
                placement={form.placement}
                creative={previewCreative}
                emptyLabel={tShared("previewEmpty")}
                desktopLabel={tShared("previewDesktop")}
                mobileLabel={tShared("previewMobile")}
              />

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label={t("startOptional")}>
                  <DateTimeField
                    value={form.start_at}
                    onChange={(v) => setForm((p) => ({ ...p, start_at: v }))}
                    clearable
                    className="h-[55px] rounded-2xl"
                  />
                </Field>
                <Field label={t("endOptional")}>
                  <DateTimeField
                    value={form.end_at}
                    onChange={(v) => setForm((p) => ({ ...p, end_at: v }))}
                    defaultTime="23:59"
                    clearable
                    className="h-[55px] rounded-2xl"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label={t("sortOrder")}>
                  <NumberField
                    value={String(form.sort_order)}
                    onChange={(v) =>
                      setForm((p) => ({ ...p, sort_order: Number(v) }))
                    }
                    integer
                    min={0}
                    max={10000}
                  />
                </Field>
                <label className="flex h-[55px] cursor-pointer items-center gap-3 self-end rounded-2xl border border-[#E2E8F0] bg-white px-4">
                  <input
                    type="checkbox"
                    name="active"
                    checked={form.active}
                    onChange={onField}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  <span className="text-sm font-bold text-[#1E293B]">
                    {t("enabledLabel")}
                  </span>
                </label>
              </div>

              {error && (
                <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-[55px] min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-[15px] font-bold leading-[22px] text-white shadow-[0px_8px_20px_rgba(37,99,235,0.25)] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                {form.id ? tDash("save") : t("create")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "h-[55px] w-full rounded-2xl border border-[#E2E8F0] px-4 text-sm font-medium leading-[21px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none";
const selectCls =
  "h-[55px] w-full rounded-2xl border border-[#E2E8F0] bg-white px-4 text-sm font-medium leading-[21px] text-[#1E293B] focus:border-[#2563EB] focus:outline-none";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block pl-1 text-xs font-bold leading-[18px] text-[#334155]">
        {label}
      </label>
      {children}
    </div>
  );
}

const NO_COUNTS: BannerCounts = {
  views: 0,
  opens: 0,
  clicks: 0,
  impressions: 0,
};

const STATE_STYLE: Record<SlotState, string> = {
  live: "bg-[#10B981] text-white",
  scheduled: "bg-[#F59E0B] text-white",
  expired: "bg-[#94A3B8] text-white",
  needs_media: "bg-[#F59E0B] text-white",
  hidden: "bg-[#94A3B8] text-white",
};

function BannerRow({
  banner,
  live,
  metrics,
  onEdit,
  onToggle,
  onDelete,
}: {
  banner: LandingBanner;
  /** selectLiveCreatives() over every enabled banner and ad. */
  live: BannerCreative[];
  metrics: BannerCounts | null;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("AdminBanners");
  const tShared = useTranslations("AdminShared");
  const tDash = useTranslations("DashboardShared");
  const tCreate = useTranslations("CreateShared");
  const tAnalytics = useTranslations("AdminAdAnalytics");
  const tone = BANNER_TONE_STYLES[banner.tone];
  // C47: CTR = clicks / impressions, as on the ad-analytics page.
  const ctr = metrics ? ctrPercent(metrics.clicks, metrics.impressions) : null;
  // Whether visitors see it right now, by the public loader's own rules.
  const creative = banner.active ? enabledBannerCreatives([banner])[0] : null;
  const state: SlotState | null = creative
    ? slotState(creative, live, Date.now())
    : null;
  const hint =
    state === "scheduled" && banner.start_at
      ? t("stateHint.scheduled", { date: tbilisiDateTimeOf(banner.start_at) })
      : state === "expired"
        ? t("stateHint.expired")
        : state === "needs_media"
          ? t("stateHint.needsMedia")
          : state === "hidden"
            ? t("stateHint.hidden", {
                title: slotHolder(banner.placement, live)?.title ?? "",
              })
            : null;
  return (
    <article
      className="overflow-hidden rounded-2xl border bg-white shadow-[0px_2px_8px_-2px_rgba(0,0,0,0.04)]"
      style={{ borderColor: tone.border }}
    >
      <div
        className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
        style={{ backgroundColor: tone.bg }}
      >
        <div className="flex items-start gap-3">
          {banner.video_url ? (
            <video
              src={banner.video_url}
              poster={banner.video_poster_url ?? banner.image_url ?? undefined}
              muted
              loop
              autoPlay
              playsInline
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
          ) : banner.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={banner.image_url}
              alt=""
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-black"
              style={{ backgroundColor: tone.iconBg, color: tone.iconText }}
            >
              i
            </span>
          )}
          <div className="min-w-0">
            <p
              className="text-sm font-black leading-tight"
              style={{ color: tone.title }}
            >
              {banner.title}
            </p>
            {banner.body && (
              <p
                className="mt-1 text-xs font-medium leading-[18px]"
                style={{ color: tone.text }}
              >
                {banner.body}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.5px] text-[#64748B]">
              <span className="rounded bg-white/70 px-2 py-1">
                {tShared(`placements.${banner.placement}`)}
              </span>
              <span className="rounded bg-white/70 px-2 py-1">
                {t(`tones.${banner.tone}`)}
              </span>
              {!banner.active && (
                <span className="rounded bg-[#EF4444] px-2 py-1 text-white">
                  {t("disabledBadge")}
                </span>
              )}
              {state && (
                <span className={`rounded px-2 py-1 ${STATE_STYLE[state]}`}>
                  {t(`state.${state}`)}
                </span>
              )}
              {banner.cta_label && banner.cta_href && (
                <span className="max-w-full break-words rounded bg-white/70 px-2 py-1 normal-case tracking-normal">
                  {banner.cta_label} → {banner.cta_href}
                </span>
              )}
            </div>
            {hint && (
              <p className="mt-2 text-[12px] font-semibold leading-[18px] text-[#92400E]">
                {hint}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex h-11 min-h-[44px] lg:h-9 lg:min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[11px] font-bold text-[#475569]"
          >
            {banner.active ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> {t("disable")}
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> {t("enable")}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-11 min-h-[44px] lg:h-9 lg:min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[11px] font-bold text-[#475569]"
          >
            <Pencil className="h-3.5 w-3.5" /> {tDash("edit")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex h-11 min-h-[44px] lg:h-9 lg:min-h-[36px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3 text-[11px] font-bold text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" /> {tCreate("delete")}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] px-5 py-2.5">
        <p className="text-[12px] font-semibold text-[#64748B]">
          {metrics
            ? tAnalytics("cardSummary", {
                impressions: formatNumber(metrics.impressions),
                opens: formatNumber(metrics.opens),
                clicks: formatNumber(metrics.clicks),
                ctr: ctr === null ? "—" : `${ctr.toFixed(1)}%`,
              })
            : null}
        </p>
        <Link
          href={`/dashboard/admin/ad-analytics?source=banner&creative=${banner.id}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[12px] font-bold text-[#2563EB] hover:underline lg:min-h-0"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          {tAnalytics("openAnalytics")}
        </Link>
      </div>
    </article>
  );
}
