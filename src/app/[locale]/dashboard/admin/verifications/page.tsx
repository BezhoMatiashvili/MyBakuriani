"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPhone, formatRelativeGe } from "@/lib/utils/format";
import { isOverBacklog } from "@/lib/admin/backlog";
import { ErrorState } from "@/components/admin/finance/ui";
import { useDayFormat } from "@/components/admin/statuses/shared";
import type { PendingListing } from "@/app/api/admin/listings/pending/route";
import ListingAuditPanel from "@/components/admin/ListingAuditPanel";
import OwnerLink from "@/components/admin/OwnerLink";
import OwnershipVerificationsPanel from "@/components/admin/OwnershipVerificationsPanel";
import { AdminSearchInput } from "@/components/admin/AdminSearchInput";
import ContentChangeDiff from "@/components/admin/ContentChangeDiff";
import { TARGET_LABELS, fieldLabel } from "@/lib/content-change/diff-display";
import type { FieldDiff } from "@/lib/content-change/types";

const PAGE_SIZE = 8;

type ReviewTab = "listings" | "changes" | "ownership";
type FilterKey = "all" | PendingListing["category"];
type ContentChangeRequest = {
  id: string;
  target_type: "profile" | "property" | "service" | "organization";
  target_id: string;
  requester_id: string;
  proposed_values: Record<string, unknown>;
  field_diff: FieldDiff;
  created_at: string;
  updated_at: string;
  request_kind: "content" | "food_discount" | "menu_item_discount";
  quoted_amount_gel?: number | null;
  quoted_duration_hours?: number | null;
  payment_error?: string | null;
  request_metadata?: Record<string, unknown> | null;
  requester?: {
    display_name?: string | null;
    role?: string | null;
    phone?: string | null;
  } | null;
};

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "ყველა" },
  { key: "rental", label: "ქირავდება" },
  { key: "sale", label: "იყიდება" },
  { key: "food", label: "კვება" },
  { key: "transport", label: "ტრანსპორტი" },
  { key: "entertainment", label: "გართობა" },
  { key: "employment", label: "სამუშაო" },
  { key: "service", label: "სერვისი" },
];

const CATEGORY_BADGE: Record<
  PendingListing["category"],
  { label: string; cls: string }
> = {
  rental: {
    label: "ქირავდება",
    cls: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
  },
  sale: {
    label: "იყიდება",
    cls: "border-[#FBCFE8] bg-[#FDF2F8] text-[#9D174D]",
  },
  food: {
    label: "კვება",
    cls: "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]",
  },
  transport: {
    label: "ტრანსპორტი",
    cls: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
  },
  entertainment: {
    label: "გართობა",
    cls: "border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]",
  },
  employment: {
    label: "სამუშაო",
    cls: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  },
  service: {
    label: "სერვისი",
    cls: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
  },
};

function tabFromParam(value: string | null): ReviewTab {
  return value === "changes" || value === "ownership" ? value : "listings";
}

function initialsOf(name: string | null | undefined): string {
  if (!name) return "მ ს";
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function VerificationsPage() {
  // Seeded from the URL so the admin_content_change_pending notification, which
  // links to ?tab=changes, actually lands on the change-request queue (and
  // admin_ownership_pending, ?tab=ownership, on the ownership queue).
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [reviewTab, setReviewTab] = useState<ReviewTab>(tabFromParam(tabParam));
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PendingListing[]>([]);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [changesCount, setChangesCount] = useState(0);
  const [ownershipCount, setOwnershipCount] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  // A failed queue load is an error, not an empty queue.
  const [loadFailed, setLoadFailed] = useState(false);
  const day = useDayFormat();

  // A bell click while already on this page changes only the query string,
  // which does not remount the page: follow it to the linked queue.
  useEffect(() => {
    setReviewTab(tabFromParam(tabParam));
  }, [tabParam]);

  // Tab clicks write ?tab= too, so the URL always names the open tab: a bell
  // link to the tab the URL already named would otherwise change nothing.
  const router = useRouter();
  const pathname = usePathname();
  function selectTab(tab: ReviewTab) {
    setReviewTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "listings") params.delete("tab");
    else params.set("tab", tab);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    void refreshCounts(active);
    return () => {
      active = false;
    };
  }, []);

  async function refreshCounts(active = true) {
    try {
      const res = await fetch("/api/admin/listings/pending/count", {
        cache: "no-store",
      });
      const payload: { changes?: number; ownership?: number } | null = res.ok
        ? await res.json()
        : null;
      if (active && payload && typeof payload.changes === "number") {
        setChangesCount(payload.changes);
      }
      if (active && payload && typeof payload.ownership === "number") {
        setOwnershipCount(payload.ownership);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/listings/pending", {
          cache: "no-store",
        });
        const payload = await res.json();
        if (!active) return;
        if (!res.ok)
          throw new Error(payload.error ?? "ვერ ჩაიტვირთა მონაცემები");
        setItems((payload.items ?? []) as PendingListing[]);
      } catch (err) {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : "შეცდომა");
        setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function quickModerate(
    item: PendingListing,
    action: "approve" | "reject",
  ) {
    let notes: string | undefined;
    if (action === "reject") {
      const input = window.prompt("მიუთითეთ უარყოფის მიზეზი (არასავალდებულო):");
      if (input === null) return;
      notes = input.trim() || undefined;
    }
    const key = `${item.kind}:${item.id}`;
    setBusyKey(key);
    try {
      const res = await fetch("/api/admin/listings/moderate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: item.kind,
          id: item.id,
          action,
          notes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "შეცდომა");
      toast.success(
        action === "approve" ? "განცხადება დამტკიცდა" : "განცხადება უარყოფილია",
      );
      removeItem(item);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "შეცდომა");
    } finally {
      setBusyKey(null);
    }
  }

  function removeItem(item: PendingListing) {
    const key = `${item.kind}:${item.id}`;
    setItems((prev) =>
      prev.filter((it) => !(it.kind === item.kind && it.id === item.id)),
    );
    setExpandedKey((cur) => (cur === key ? null : cur));
  }

  const counts = useMemo(() => {
    const map: Record<FilterKey, number> = {
      all: items.length,
      rental: 0,
      sale: 0,
      food: 0,
      transport: 0,
      entertainment: 0,
      employment: 0,
      service: 0,
    };
    for (const it of items) map[it.category] += 1;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const byCategory =
      filter === "all" ? items : items.filter((it) => it.category === filter);
    const q = search.trim().toLowerCase();
    if (!q) return byCategory;
    const digits = q.replace(/\D/g, "");
    return byCategory.filter(
      (it) =>
        it.id.toLowerCase().includes(q) ||
        it.title.toLowerCase().includes(q) ||
        (it.owner?.display_name ?? "").toLowerCase().includes(q) ||
        (digits.length > 0 &&
          (it.owner?.phone ?? "").replace(/\D/g, "").includes(digits)),
    );
  }, [items, filter, search]);

  const rows = useMemo(() => {
    return filtered.map((item) => {
      const createdAt = item.created_at ? new Date(item.created_at) : null;
      const elapsedHours = createdAt
        ? Math.max(
            1,
            Math.floor((nowTick - createdAt.getTime()) / (1000 * 60 * 60)),
          )
        : 0;
      return {
        ...item,
        elapsedHours,
        isOver24: isOverBacklog(item.created_at, nowTick),
      };
    });
  }, [filtered, nowTick]);

  // The whole queue, not what the search or category chip leaves on screen.
  const over24Count = items.filter((it) =>
    isOverBacklog(it.created_at, nowTick),
  ).length;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = rows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const pageWindow = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push("...");
    for (
      let i = Math.max(2, safePage - 1);
      i <= Math.min(totalPages - 1, safePage + 1);
      i += 1
    ) {
      pages.push(i);
    }
    if (safePage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  if (reviewTab === "changes") {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 pb-10">
        <VerificationTabs
          active="changes"
          onChange={selectTab}
          listingsCount={items.length}
          changesCount={changesCount}
          ownershipCount={ownershipCount}
        />
        <ContentChangeRequestsPanel onModerated={() => refreshCounts()} />
      </div>
    );
  }

  // Its own branch, never inside the listings tab: that tab's owner/NAPR
  // block must stay the only one on the page (e2e/dashboards/admin.spec.ts).
  if (reviewTab === "ownership") {
    return (
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 pb-10">
        <VerificationTabs
          active="ownership"
          onChange={selectTab}
          listingsCount={items.length}
          changesCount={changesCount}
          ownershipCount={ownershipCount}
        />
        <OwnershipVerificationsPanel onChanged={() => refreshCounts()} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 pb-10">
      <div className="space-y-2">
        <h1 className="text-[32px] font-black leading-8 tracking-[-0.8px] text-[#0F172A]">
          ვერიფიკაციის გვერდი
        </h1>
        <p className="text-[14px] font-medium leading-[21px] text-[#64748B]">
          ყველა კატეგორიის ახალი განცხადებების შემოწმება
        </p>
      </div>

      <VerificationTabs
        active="listings"
        onChange={selectTab}
        listingsCount={items.length}
        changesCount={changesCount}
        ownershipCount={ownershipCount}
      />

      <div data-jev-public className="flex flex-wrap items-center gap-2">
        {FILTERS.map(({ key, label }) => {
          const isActive = filter === key;
          const count = counts[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                isActive
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#F1F5F9] text-[#475569]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {over24Count > 0 && (
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-5 py-2 text-[13px] font-semibold text-[#B45309]">
            <AlertTriangle className="h-4 w-4" />
            &gt;24h რიგში ({over24Count})
          </span>
        </div>
      )}

      <AdminSearchInput
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onClear={() => {
          setSearch("");
          setPage(1);
        }}
        placeholder="ძიება (ID, სახელი, ტელეფონი)..."
      />

      <section className="overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0px_4px_20px_-2px_rgba(0,0,0,0.04)]">
        <div className="hidden lg:grid lg:grid-cols-[1.2fr_140px_1.6fr_140px_160px_32px] items-center gap-3 border-b border-[#EDF2F7] px-6 py-4 text-sm font-semibold text-[#64748B]">
          <span>მესაკუთრე</span>
          <span>კატეგორია</span>
          <span>განცხადება</span>
          <span>გადახედვა</span>
          <span className="text-center">მოქმედება</span>
          <span />
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : loadFailed ? (
          <div className="p-6">
            <ErrorState
              message="ვერ ჩაიტვირთა მონაცემები"
              onRetry={() => window.location.reload()}
            />
          </div>
        ) : paginated.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 text-[#94A3B8]">
            <Search className="h-9 w-9" />
            <p className="text-sm">დასამტკიცებელი განცხადებები ვერ მოიძებნა</p>
          </div>
        ) : (
          paginated.map((item) => {
            const key = `${item.kind}:${item.id}`;
            const badge = CATEGORY_BADGE[item.category];
            const isExpanded = expandedKey === key;
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="border-b border-[#F1F5F9] last:border-b-0"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedKey(isExpanded ? null : key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setExpandedKey(isExpanded ? null : key);
                    }
                  }}
                  aria-expanded={isExpanded}
                  className={`grid cursor-pointer grid-cols-1 gap-3 lg:grid-cols-[1.2fr_140px_1.6fr_140px_160px_32px] items-center px-6 py-5 transition-colors hover:bg-[#F8FAFC] ${
                    isExpanded ? "bg-[#F8FAFC]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF2F7] text-sm font-black text-[#475569]">
                      {initialsOf(item.owner?.display_name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-black leading-6 text-[#0F172A]">
                        <OwnerLink ownerId={item.owner?.id}>
                          {item.owner?.display_name ?? "—"}
                        </OwnerLink>
                      </p>
                      <p className="truncate text-sm font-medium text-[#94A3B8]">
                        {item.owner?.phone
                          ? formatPhone(item.owner.phone)
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <span
                      className={`inline-flex rounded-lg border px-3 py-1.5 text-[12px] font-extrabold tracking-[0.6px] ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold leading-[22px] text-[#0F172A]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {day(item.created_at)} •{" "}
                      {item.elapsedHours > 0
                        ? formatRelativeGe(item.created_at, "ka", nowTick) ||
                          "ახლახან"
                        : "ახალი"}
                    </p>
                  </div>

                  <div>
                    <a
                      href={item.preview_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-bold text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF]"
                    >
                      <Eye className="h-4 w-4" />
                      ნახე საიტზე
                    </a>
                  </div>

                  <div className="flex justify-start gap-2 lg:justify-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        quickModerate(item, "approve");
                      }}
                      disabled={busyKey === key}
                      aria-label="დადასტურება"
                      data-jev-label="დადასტურება"
                      className="inline-flex h-12 min-h-[44px] w-12 items-center justify-center rounded-xl bg-[#059669] text-white shadow-[0px_8px_20px_rgba(5,150,105,0.25)] transition-colors hover:bg-[#047857] disabled:opacity-50"
                    >
                      {busyKey === key ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Check className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        quickModerate(item, "reject");
                      }}
                      disabled={busyKey === key}
                      aria-label="უარყოფა"
                      data-jev-label="უარყოფა"
                      className="inline-flex h-12 min-h-[44px] w-12 items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <ChevronDown
                    className={`h-5 w-5 text-[#94A3B8] transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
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
                        kind={item.kind}
                        id={item.id}
                        onModerated={() => removeItem(item)}
                      />
                    </motion.section>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </section>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {pageWindow.map((entry, idx) =>
            entry === "..." ? (
              <span key={`dots-${idx}`} className="px-1 text-xl text-[#94A3B8]">
                ...
              </span>
            ) : (
              <button
                type="button"
                key={entry}
                onClick={() => setPage(entry)}
                className={`inline-flex h-12 w-12 items-center justify-center rounded-full border text-lg font-bold ${
                  safePage === entry
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-[#E2E8F0] bg-white text-[#334155]"
                }`}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

function VerificationTabs({
  active,
  onChange,
  listingsCount = 0,
  changesCount = 0,
  ownershipCount = 0,
}: {
  active: ReviewTab;
  onChange: (tab: ReviewTab) => void;
  listingsCount?: number;
  changesCount?: number;
  ownershipCount?: number;
}) {
  // Three tabs no longer fit a 375 px screen: the strip scrolls sideways
  // instead of squeezing the labels.
  return (
    <div
      data-jev-public
      className="flex gap-2 overflow-x-auto border-b border-[#E2E8F0]"
    >
      <button
        type="button"
        onClick={() => onChange("listings")}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-3 text-sm font-bold ${active === "listings" ? "border-b-2 border-[#2563EB] text-[#2563EB]" : "text-[#64748B]"}`}
      >
        ახალი განცხადებები
        {listingsCount > 0 && (
          <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1.5 text-[10px] font-extrabold text-white">
            {listingsCount}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onChange("changes")}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-3 text-sm font-bold ${active === "changes" ? "border-b-2 border-[#2563EB] text-[#2563EB]" : "text-[#64748B]"}`}
      >
        ცვლილების მოთხოვნები
        {changesCount > 0 && (
          <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1.5 text-[10px] font-extrabold text-white">
            {changesCount}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onChange("ownership")}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-3 text-sm font-bold ${active === "ownership" ? "border-b-2 border-[#2563EB] text-[#2563EB]" : "text-[#64748B]"}`}
      >
        მესაკუთრეობა
        {ownershipCount > 0 && (
          <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1.5 text-[10px] font-extrabold text-white">
            {ownershipCount}
          </span>
        )}
      </button>
    </div>
  );
}

function ContentChangeRequestsPanel({
  onModerated,
}: {
  onModerated?: () => void;
}) {
  const [items, setItems] = useState<ContentChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const day = useDayFormat();
  const tShared = useTranslations("AdminShared");
  const roleLabel = (role?: string | null) =>
    !role ? "" : tShared.has(`roles.${role}`) ? tShared(`roles.${role}`) : role;
  const load = async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const response = await fetch(
        "/api/admin/content-change-requests?status=pending",
        { cache: "no-store" },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "შეცდომა");
      setItems(payload.items ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "შეცდომა");
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const moderate = async (
    item: ContentChangeRequest,
    action: "approve" | "reject",
  ) => {
    const reason =
      action === "reject"
        ? window.prompt("მიუთითეთ უარყოფის მიზეზი:")
        : undefined;
    if (action === "reject" && !reason?.trim()) return;
    setBusy(item.id);
    try {
      const response = await fetch(
        `/api/admin/content-change-requests/${item.id}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            reason,
            expectedUpdatedAt: item.updated_at,
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "შეცდომა");
      const resultStatus = payload.result?.status as string | undefined;
      const expectedStatus = action === "approve" ? "approved" : "rejected";
      if (resultStatus !== expectedStatus) {
        await load();
        throw new Error(
          resultStatus === "superseded"
            ? "მოთხოვნა უფრო ახალმა ცვლილებამ ჩაანაცვლა"
            : "მოთხოვნა აღარ არის განხილვის მდგომარეობაში",
        );
      }
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      toast.success(
        action === "approve" ? "ცვლილება დამტკიცდა" : "ცვლილება უარყოფილია",
      );
      onModerated?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "შეცდომა");
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className="overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0px_4px_20px_-2px_rgba(0,0,0,0.04)]">
      <div className="border-b border-[#EDF2F7] px-6 py-5">
        <h1 className="text-xl font-black text-[#0F172A]">
          საჯარო კონტენტის ცვლილებები
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          დამტკიცებამდე მოქმედი კონტენტი უცვლელი რჩება.
        </p>
      </div>
      {loading ? (
        <div className="space-y-3 p-6">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : loadFailed ? (
        <div className="p-6">
          <ErrorState
            message="ვერ ჩაიტვირთა მონაცემები"
            onRetry={() => void load()}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center text-sm font-medium text-[#94A3B8]">
          მიმდინარე მოთხოვნები არ არის
        </div>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className="border-b border-[#F1F5F9] last:border-0"
          >
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              {/* A div, not a button: the requester's name inside is a link. */}
              <div
                role="button"
                tabIndex={0}
                className="min-w-0 cursor-pointer text-left"
                onClick={() =>
                  setExpanded(expanded === item.id ? null : item.id)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpanded(expanded === item.id ? null : item.id);
                  }
                }}
                aria-expanded={expanded === item.id}
              >
                <p className="font-black text-[#0F172A]">
                  <OwnerLink ownerId={item.requester_id}>
                    {item.requester?.display_name ?? "—"}
                  </OwnerLink>{" "}
                  <span className="ml-2 rounded bg-[#EFF6FF] px-2 py-1 text-xs text-[#1D4ED8]">
                    {item.request_kind === "food_discount"
                      ? "რესტორნის ფასდაკლება"
                      : item.request_kind === "menu_item_discount"
                        ? "კერძის ფასდაკლება"
                        : (TARGET_LABELS[item.target_type] ?? item.target_type)}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {roleLabel(item.requester?.role)} ·{" "}
                  {day(item.created_at)} ·{" "}
                  {item.request_kind === "food_discount"
                    ? `−${String(item.proposed_values.discount_percent ?? "?")}% · ${Number(item.quoted_amount_gel ?? 0).toFixed(2)} ₾ · ${item.quoted_duration_hours ?? 0} სთ`
                    : item.request_kind === "menu_item_discount"
                      ? `${String(item.request_metadata?.menu_item_name ?? "—")} · ${String(item.request_metadata?.menu_item_price ?? "?")}₾ · −${String(item.proposed_values.discount_percent ?? "?")}% · ${Number(item.quoted_amount_gel ?? 0).toFixed(2)} ₾ · ${item.quoted_duration_hours ?? 0} სთ`
                      : `${Object.keys(item.field_diff).length} ველი: ${Object.keys(item.field_diff).map(fieldLabel).join(", ")}`}
                </p>
                {item.payment_error === "insufficient_balance" && (
                  <p className="mt-1 text-xs font-bold text-[#B45309]">
                    ბალანსი არასაკმარისია — მოთხოვნა pending რჩება
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy === item.id}
                  onClick={() => moderate(item, "approve")}
                  data-jev-label="დამტკიცება"
                  className="min-h-[44px] flex-1 rounded-xl bg-[#059669] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 sm:flex-none"
                >
                  დამტკიცება
                </button>
                <button
                  type="button"
                  disabled={busy === item.id}
                  onClick={() => moderate(item, "reject")}
                  data-jev-label="უარყოფა"
                  className="min-h-[44px] flex-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-bold text-[#DC2626] disabled:opacity-50 sm:flex-none"
                >
                  უარყოფა
                </button>
              </div>
            </div>
            {expanded === item.id && (
              <div className="border-t border-[#EDF2F7] bg-[#F8FAFC] p-3 sm:p-5">
                <ContentChangeDiff diff={item.field_diff} />
              </div>
            )}
          </div>
        ))
      )}
    </section>
  );
}
