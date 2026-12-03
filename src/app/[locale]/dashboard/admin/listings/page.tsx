"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  Check,
  ChevronDown,
  Eye,
  History,
  Loader2,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import ListingAuditPanel from "@/components/admin/ListingAuditPanel";
import OwnerLink from "@/components/admin/OwnerLink";
import DeleteListingDialog, {
  DeleteListingButton,
  type DeleteTarget,
} from "@/components/dashboard/DeleteListingDialog";
import { AdminSearchInput } from "@/components/admin/AdminSearchInput";
import { Link } from "@/i18n/navigation";
import { formatPrice, formatSaleOwnPrice } from "@/lib/utils/format";
import { propertyViewUrl, serviceViewUrl } from "@/lib/utils/listingUrls";
import type { Tables } from "@/lib/types/database";
import ListingNumber from "@/components/shared/ListingNumber";
import {
  CATEGORY_VALUES,
  OWNER_PARAM,
  filterByOwner,
  inCategory,
  searchListings,
  type ListingCategory,
} from "@/lib/admin-listing-search";

type ListingRow = {
  id: string;
  listing_number: number | null;
  kind: "property" | "service";
  title: string;
  status: string | null;
  views_count: number | null;
  owner_id: string;
  owner: { display_name: string; phone: string | null } | null;
  phone: string | null;
  price_per_night?: number | null;
  // A sale's price columns (C54), printed in its seller's currency.
  sale_price: number | null;
  sale_price_gel: number | null;
  sale_price_currency: string | null;
  type?: string;
  category?: string;
  location?: string | null;
  is_new?: boolean | null;
  is_for_sale?: boolean | null;
};

const STATUS_BADGES: Record<string, string> = {
  active: "border-[#D1FAE5] bg-[#ECFDF5] text-[#10B981]",
  blocked: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  pending: "border-[#FEF3C7] bg-[#FEF9C3] text-[#B45309]",
  draft: "border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B]",
};

function ListingsPageContent() {
  const t = useTranslations("AdminListings");
  const tShared = useTranslations("AdminShared");
  const tDash = useTranslations("DashboardShared");
  const tLogs = useTranslations("AdminLogs");

  const CATEGORY_OPTIONS = useMemo(
    () =>
      CATEGORY_VALUES.map((value) => ({
        value,
        label: t(`categories.${value}`),
      })),
    [t],
  );
  const [category, setCategory] = useState<ListingCategory>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [rows, setRows] = useState<ListingRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [search, setSearch] = useState("");
  // One silent auto-retry per failure: transient auth/network hiccups (e.g.
  // Supabase 522s make requireAdmin briefly return 401) shouldn't strand the
  // admin on an error screen.
  const retriedRef = useRef(false);
  // `?owner=<profile id>`: one account's listings. Read on every render: the
  // owner links on this page itself change it without leaving the page.
  const ownerId = useSearchParams().get(OWNER_PARAM);
  const [shownOwner, setShownOwner] = useState(ownerId);
  if (shownOwner !== ownerId) {
    // A new owner starts from all categories and no search, as a new search
    // does (changeSearch): a leftover filter would hide part of their listings.
    setShownOwner(ownerId);
    setCategory("all");
    setSearch("");
    setExpandedId(null);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/listings", { cache: "no-store" });
      const text = await res.text();
      const payload = text
        ? (JSON.parse(text) as { error?: string; rows?: unknown[] })
        : {};
      if (!res.ok || !Array.isArray(payload.rows)) {
        throw new Error(payload.error ?? `status ${res.status}`);
      }
      type RowPayload = (Tables<"properties"> | Tables<"services">) & {
        kind: "property" | "service";
        owner: ListingRow["owner"];
      };
      setRows(
        (payload.rows as RowPayload[]).map((r) => {
          const asProperty = r as Tables<"properties"> & RowPayload;
          const asService = r as Tables<"services"> & RowPayload;
          const isProperty = r.kind === "property";
          return {
            id: r.id,
            listing_number: r.listing_number ?? null,
            kind: r.kind,
            title: r.title,
            status: r.status,
            views_count: r.views_count ?? 0,
            owner_id: r.owner_id,
            owner: r.owner,
            phone: r.phone,
            price_per_night: isProperty ? asProperty.price_per_night : null,
            sale_price: isProperty ? asProperty.sale_price : null,
            sale_price_gel: isProperty ? asProperty.sale_price_gel : null,
            sale_price_currency: isProperty
              ? asProperty.sale_price_currency
              : null,
            type: isProperty ? asProperty.type : undefined,
            category: isProperty ? undefined : asService.category,
            location: r.location ?? null,
            is_new: isProperty ? null : (asService.is_new ?? false),
            is_for_sale: isProperty ? asProperty.is_for_sale : null,
          } satisfies ListingRow;
        }),
      );
      setLoadError(false);
      retriedRef.current = false;
    } catch {
      setRows([]);
      setLoadError(true);
      if (!retriedRef.current) {
        retriedRef.current = true;
        setTimeout(() => {
          load();
        }, 1500);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(
    id: string,
    kind: "property" | "service",
    nextStatus: "active" | "blocked" | "draft",
  ) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, kind, status: nextStatus }),
      });
      const text = await res.text();
      const payload = text
        ? (JSON.parse(text) as { error?: string })
        : ({} as { error?: string });
      if (!res.ok) throw new Error(payload.error ?? tShared("error"));
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
      );
      toast.success(tShared("statusUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tShared("error"));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleIsNew(id: string, nextValue: boolean) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, kind: "service", is_new: nextValue }),
      });
      const text = await res.text();
      const payload = text
        ? (JSON.parse(text) as { error?: string })
        : ({} as { error?: string });
      if (!res.ok) throw new Error(payload.error ?? tShared("error"));
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, is_new: nextValue } : r)),
      );
      toast.success(nextValue ? t("markedNew") : t("unmarkedNew"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tShared("error"));
    } finally {
      setBusyId(null);
    }
  }

  const currentCategory =
    CATEGORY_OPTIONS.find((o) => o.value === category) ?? CATEGORY_OPTIONS[0];

  // The owner narrows first, then the search, then the category: the category
  // narrows what the search found, and an ID or a phone is looked up among the
  // listings left after the owner.
  const ownerRows = useMemo(() => filterByOwner(rows, ownerId), [rows, ownerId]);
  const ownerName = ownerRows[0]?.owner?.display_name;
  const filteredRows = useMemo(
    () =>
      searchListings(ownerRows, search).filter((r) => inCategory(r, category)),
    [ownerRows, search, category],
  );
  const ownerCount = new Set(filteredRows.map((r) => r.owner_id)).size;

  function pickCategory(next: ListingCategory) {
    if (next !== category) setExpandedId(null);
    setCategory(next);
  }

  function changeSearch(next: string) {
    // Every new search starts from all categories: a leftover filter would hide
    // part of what the person uploaded, even the listing whose ID was typed.
    if (next.trim() && next.trim() !== search.trim()) pickCategory("all");
    setSearch(next);
  }

  return (
    <div className="bg-[#F8FAFC]">
      <div className="h-full w-full px-0 py-0">
        <div className="mb-6 flex w-full flex-wrap items-start justify-between gap-6 pb-2">
          <div>
            <h1 className="text-[32px] font-black leading-8 tracking-[-0.8px] text-[#0F172A]">
              {t("title")}
            </h1>
            <p className="mt-2 text-sm font-medium leading-[21px] text-[#64748B]">
              {t("subtitle")}
            </p>
          </div>
          <div className="relative w-[240px] shrink-0 pt-2">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex h-[44px] w-full items-center justify-between rounded-xl border border-[#2563EB] bg-white px-4"
            >
              <span className="text-[13px] font-bold text-[#334155]">
                {currentCategory.label}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#2563EB] transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-[48px] z-20 w-full rounded-xl border border-[#ECFDF5] bg-white py-1.5 shadow-[0_15px_35px_rgba(0,0,0,0.08)]">
                {CATEGORY_OPTIONS.map((option) => {
                  const active = option.value === category;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        pickCategory(option.value);
                        setMenuOpen(false);
                      }}
                      className={`flex h-[44px] w-full items-center justify-between border-t border-[#F8FAFC] px-4 text-left first:border-t-0 ${
                        active ? "bg-[#EFF6FF]" : "bg-white"
                      }`}
                    >
                      <span
                        className={`text-[13px] ${
                          active
                            ? "font-bold text-[#2563EB]"
                            : "font-medium text-[#475569]"
                        }`}
                      >
                        {option.label}
                      </span>
                      <Check
                        className={`h-[13px] w-[13px] text-[#2563EB] ${
                          active ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {ownerId && !loading && !loadError ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-5 py-3">
            <p className="text-[13px] font-bold text-[#1E3A8A]">
              {ownerName
                ? t("ownerFilter", { name: ownerName, count: ownerRows.length })
                : tShared("ownerListingsLink")}
            </p>
            <Link
              href="/dashboard/admin/listings"
              className="inline-flex min-h-[44px] items-center text-[13px] font-bold text-[#2563EB] underline-offset-2 hover:underline"
            >
              {t("ownerFilterClear")}
            </Link>
          </div>
        ) : null}

        <AdminSearchInput
          value={search}
          onChange={changeSearch}
          placeholder={t("searchPlaceholder")}
          className="mb-4"
        />
        {search.trim() && !loading && filteredRows.length > 0 ? (
          <p className="-mt-2 mb-4 text-[13px] font-bold text-[#64748B]">
            {t("searchSummary", {
              count: filteredRows.length,
              owners: ownerCount,
            })}
          </p>
        ) : null}

        <div className="w-full overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-[0_4px_20px_-2px_rgba(0,0,0,0.04)]">
          <div className="hidden lg:grid lg:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 border-b border-[#E2E8F0] bg-[#F8FAFCCC] px-6 py-5 text-[11px] font-bold uppercase tracking-[1.2px] text-[#64748B]">
            <span>{t("colObject")}</span>
            <span>{t("colOwner")}</span>
            <span>{t("colPrice")}</span>
            <span>{t("colStatus")}</span>
            <span className="text-right">{t("colActions")}</span>
          </div>

          {loading ? (
            <div className="space-y-2 p-6">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : loadError ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-sm text-[#94A3B8]">
              <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
              <span>{t("loadError")}</span>
              <button
                type="button"
                onClick={() => load()}
                className="inline-flex h-10 items-center rounded-xl bg-[#2563EB] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                {t("retry")}
              </button>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center text-sm text-[#94A3B8]">
              {t("empty")}
            </div>
          ) : (
            filteredRows.map((row) => {
              const price =
                row.price_per_night != null
                  ? `${formatPrice(row.price_per_night)}${tShared("perNight")}`
                  : (formatSaleOwnPrice(row) ?? "—");
              const isBusy = busyId === row.id;
              const previewUrl = `${
                row.kind === "property"
                  ? propertyViewUrl({
                      id: row.id,
                      is_for_sale: row.is_for_sale,
                      type: row.type,
                    })
                  : serviceViewUrl({ id: row.id, category: row.category ?? "" })
              }?preview=1`;
              const statusKey = row.status ?? "pending";
              const statusLabel = (
                ["active", "blocked", "pending", "draft"] as const
              ).includes(statusKey as "active")
                ? tShared(
                    `listingStatus.${statusKey as "active" | "blocked" | "pending" | "draft"}`,
                  )
                : (row.status ?? "—");
              const statusBadge =
                STATUS_BADGES[row.status ?? "pending"] ?? STATUS_BADGES.pending;
              const isExpanded = expandedId === row.id;
              return (
                <div
                  key={row.id}
                  className="border-b border-[#F1F5F9] last:border-b-0"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(isExpanded ? null : row.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpandedId(isExpanded ? null : row.id);
                      }
                    }}
                    aria-expanded={isExpanded}
                    className={`grid cursor-pointer grid-cols-1 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:gap-4 items-center px-6 py-5 transition-colors hover:bg-[#F8FAFC] ${
                      isExpanded ? "bg-[#F8FAFC]" : ""
                    }`}
                  >
                    <div>
                      <p className="text-sm font-black leading-[19px] text-[#1E293B]">
                        {row.title}
                      </p>
                      <ListingNumber
                        value={row.listing_number}
                        className="mt-1 block text-[11px] font-bold text-[#64748B]"
                      />
                      <p className="mt-1 text-[11px] font-bold text-[#94A3B8]">
                        {tShared("viewsMeta", {
                          meta: row.type ?? row.category ?? "",
                          views: row.views_count ?? 0,
                          location: row.location ?? "—",
                        })}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-[#334155]">
                      <OwnerLink ownerId={row.owner_id}>
                        {row.owner?.display_name ?? "—"}
                      </OwnerLink>
                    </p>
                    <p className="text-sm font-bold text-[#0F172A]">{price}</p>
                    <span
                      className={`inline-flex w-fit rounded-md border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.5px] ${statusBadge}`}
                    >
                      {statusLabel}
                    </span>
                    <div className="flex justify-start gap-2 lg:justify-end">
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex h-9 min-h-[36px] w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                        aria-label={t("viewOnSite")}
                        title={t("viewOnSite")}
                      >
                        <Eye className="h-3 w-3" />
                      </a>
                      <Link
                        href={`/dashboard/admin/logs?${row.kind}=${row.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex h-9 min-h-[36px] w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                        aria-label={tLogs("title")}
                        title={tLogs("title")}
                      >
                        <History className="h-3 w-3" />
                      </Link>
                      {row.kind === "service" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleIsNew(row.id, !row.is_new);
                          }}
                          disabled={isBusy}
                          className={`inline-flex h-9 min-h-[36px] w-9 items-center justify-center rounded-xl border disabled:opacity-50 ${
                            row.is_new
                              ? "border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]"
                              : "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
                          }`}
                          aria-label={
                            row.is_new ? t("removeNewBadge") : t("markNew")
                          }
                          title={row.is_new ? t("newOn") : t("newOff")}
                        >
                          <Sparkles className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatus(
                            row.id,
                            row.kind,
                            row.status === "active" ? "blocked" : "active",
                          );
                        }}
                        disabled={isBusy}
                        className="inline-flex h-9 min-h-[36px] w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] disabled:opacity-50"
                        aria-label={
                          row.status === "active" ? t("pause") : t("activate")
                        }
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : row.status === "active" ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatus(row.id, row.kind, "draft");
                        }}
                        disabled={isBusy}
                        className="inline-flex h-9 min-h-[36px] w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] disabled:opacity-50"
                        aria-label={t("moveToDraft")}
                        title={t("moveToDraft")}
                      >
                        <Archive className="h-3 w-3" />
                      </button>
                      {/* Enter on the button must not also toggle the row. */}
                      <span onKeyDown={(e) => e.stopPropagation()}>
                        <DeleteListingButton
                          className="h-9 min-h-9 w-9 min-w-9 bg-[#FEF2F2] [&_svg]:size-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({
                              kind: row.kind,
                              id: row.id,
                              title: row.title,
                            });
                          }}
                        />
                      </span>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.section
                        key="panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <ListingAuditPanel
                          kind={row.kind}
                          id={row.id}
                          onModerated={() => {
                            setExpandedId(null);
                            load();
                          }}
                          onChange={() => load()}
                        />
                      </motion.section>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>

      <DeleteListingDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(id) => {
          setRows((prev) => prev.filter((r) => r.id !== id));
          setExpandedId((current) => (current === id ? null : current));
        }}
      />
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense>
      <ListingsPageContent />
    </Suspense>
  );
}
