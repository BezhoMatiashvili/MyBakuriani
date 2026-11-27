"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import {
  CreditCard,
  Pencil,
  Eye,
  AlertTriangle,
  Plus,
  Rocket,
  Zap,
  Percent,
  BarChart3,
} from "lucide-react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import StatCard from "@/components/cards/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatDate,
  formatDateShort,
  formatNumber,
  formatPrice,
} from "@/lib/utils/format";
import PaymentModal from "@/components/renter/PaymentModal";
import { MEMBERSHIP_PARAM } from "@/lib/support/actions";
import VipInfoModal, {
  type VipInfoTier,
} from "@/components/renter/VipInfoModal";
import PackagePromotionPicker from "@/components/dashboard/PackagePromotionPicker";
import DeleteListingDialog, {
  DeleteListingButton,
  type DeleteTarget,
} from "@/components/dashboard/DeleteListingDialog";
import ListingPromotionBadges from "@/components/dashboard/ListingPromotionBadges";
import { OwnershipStatusChip } from "@/components/dashboard/OwnershipStatusChip";
import { propertyViewUrl } from "@/lib/utils/listingUrls";
import { formatGelAmount, isSuperVipActive } from "@/lib/utils/pricing";
import { windowsOverlap } from "@/lib/membership/plans";
import type { Tables } from "@/lib/types/database";
import {
  loadRenterOverview,
  type OwnerStats,
  type RenterOverview,
} from "./loadOverview";

const ListingAnalyticsPanel = dynamic(
  () => import("@/components/renter/ListingAnalyticsPanel"),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="mt-3 h-[180px] w-full rounded-2xl sm:mt-4" />
    ),
  },
);

type Property = Tables<"properties">;

const statusLabelKeys: Record<string, string> = {
  active: "statuses.active",
  blocked: "statuses.blocked",
  pending: "statuses.pending",
  draft: "statuses.draft",
};

const statusDotColor: Record<string, string> = {
  active: "bg-[#10B981]",
  blocked: "bg-[#EF4444]",
  pending: "bg-[#F59E0B]",
  draft: "bg-[#94A3B8]",
};

const statusTextColor: Record<string, string> = {
  active: "text-[#10B981]",
  blocked: "text-[#EF4444]",
  pending: "text-[#F59E0B]",
  draft: "text-[#64748B]",
};

function formatViews(count: number) {
  if (count < 1000) return String(count);
  return `${(count / 1000).toFixed(1)}k`;
}

export default function RenterDashboardClient({
  userId,
  initial,
  initialSmartMatchCount,
}: {
  userId: string;
  initial: RenterOverview;
  initialSmartMatchCount: number;
}) {
  const t = useTranslations("RenterDashboard");
  const tShared = useTranslations("DashboardShared");
  const locale = useLocale();
  const supabase = createClient();

  // Seeded from the server render — content is present on first paint, so there
  // is no loading skeleton on initial load. Realtime updates refresh silently.
  const [loading] = useState(false);
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(
    initial.profile,
  );
  const [properties, setProperties] = useState<Property[]>(initial.properties);
  const [stats, setStats] = useState<OwnerStats | null>(initial.stats);
  const [walletBalance, setWalletBalance] = useState(initial.walletBalance);
  const [membershipExpiresAt, setMembershipExpiresAt] = useState(
    initial.membershipExpiresAt,
  );
  const [membershipPending, setMembershipPending] = useState(
    initial.membershipPending,
  );
  const [membershipPendingExpiresAt, setMembershipPendingExpiresAt] = useState(
    initial.membershipPendingExpiresAt,
  );
  const [membershipPendingStartsAt, setMembershipPendingStartsAt] = useState(
    initial.membershipPendingStartsAt,
  );
  const [membershipUpcoming, setMembershipUpcoming] = useState(
    initial.membershipUpcoming,
  );
  const [membershipCovered, setMembershipCovered] = useState(
    initial.membershipCovered,
  );
  const [membershipPlans, setMembershipPlans] = useState(
    initial.membershipPlans,
  );
  // Another season can still be bought while one is active (e.g. winter during
  // summer); a plan overlapping an already-paid window is not sold.
  const canBuyMembership = membershipPlans.some(
    (plan) =>
      !membershipCovered.some((window) =>
        windowsOverlap(window, {
          startsAt: plan.window_start,
          expiresAt: plan.window_end,
        }),
      ),
  );
  // Seeded from the server render, same as everything else above — avoids a
  // client round trip (and a flash of 0) purely to re-fetch a number the page
  // already computed server-side.
  const [matchesCount, setMatchesCount] = useState(initialSmartMatchCount);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // `?membership=1` (the support assistant's membership button, C43) opens
  // the payment window when its own button would be enabled; the renter
  // still chooses and pays there. The param is dropped so a reload doesn't
  // reopen it.
  const membershipParam = useSearchParams().get(MEMBERSHIP_PARAM);
  useEffect(() => {
    if (membershipParam === null) return;
    if (!membershipPending && canBuyMembership) setPaymentModalOpen(true);
    const url = new URL(window.location.href);
    url.searchParams.delete(MEMBERSHIP_PARAM);
    window.history.replaceState(null, "", url);
    // Read once per link; the gate uses the values of that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membershipParam]);
  const [vipModal, setVipModal] = useState<{
    open: boolean;
    tier: VipInfoTier;
  }>({ open: false, tier: "super-vip" });
  const [pickerModal, setPickerModal] = useState<{
    open: boolean;
    tier: VipInfoTier;
    /** Listing whose row button opened the picker (preselected). */
    listingId?: string;
  }>({ open: false, tier: "super-vip" });

  useEffect(() => {
    // Single source of truth for every Smart Match number on the site: open
    // requests this renter has not answered yet. The sidebar promo card and the
    // inbox's "შემოსავალი მოთხოვნები" stat resolve to the same value, so the
    // three can no longer disagree.
    async function refreshMatches() {
      const { data, error } = await supabase.rpc(
        "smart_match_actionable_count",
      );
      if (!error) setMatchesCount(data ?? 0);
    }

    function applyOverview(data: RenterOverview) {
      setProfile(data.profile);
      setProperties(data.properties);
      setStats(data.stats);
      setWalletBalance(data.walletBalance);
      setMembershipExpiresAt(data.membershipExpiresAt);
      setMembershipPending(data.membershipPending);
      setMembershipPendingExpiresAt(data.membershipPendingExpiresAt);
      setMembershipPendingStartsAt(data.membershipPendingStartsAt);
      setMembershipUpcoming(data.membershipUpcoming);
      setMembershipCovered(data.membershipCovered);
      setMembershipPlans(data.membershipPlans);
      void refreshMatches();
    }

    // Live: new bookings (income/receivable) and membership changes refresh the
    // overview without a reload. `properties` is deliberately not subscribed —
    // it is not in the supabase_realtime publication (contract C7).
    const channel = supabase
      .channel("renter-overview-rt")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
          filter: `owner_id=eq.${userId}`,
        },
        () => loadRenterOverview(supabase, userId).then(applyOverview),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_subscriptions",
          filter: `user_id=eq.${userId}`,
        },
        () => loadRenterOverview(supabase, userId).then(applyOverview),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const firstName = profile?.display_name?.split(" ")[0] ?? t("defaultName");
  const activeCount = properties.filter(
    (property) => property.status === "active",
  ).length;

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Welcome */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        data-testid="renter-welcome-card"
        className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_1px_3px_rgba(0,0,0,0.03)] sm:space-y-2 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
      >
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-[28px] font-black leading-[34px] text-[#0F172A] sm:text-[36px] sm:leading-[44px]">
            {t("welcome", { name: firstName })}
          </h1>
          <span
            className={`mt-1 shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold ${
              membershipExpiresAt
                ? "bg-[#DCFCE7] text-[#15803D]"
                : membershipPending
                  ? "bg-[#FEF3C7] text-[#B45309]"
                  : "bg-[#F1F5F9] text-[#64748B]"
            }`}
          >
            {membershipExpiresAt
              ? t("statuses.active")
              : membershipPending
                ? t("statuses.pending")
                : t("membershipInactive")}
          </span>
        </div>
        <p className="mt-2 text-[13px] font-medium leading-5 text-[#64748B] sm:text-[14px]">
          {membershipExpiresAt
            ? t.rich("seasonActive", {
                date: formatDate(membershipExpiresAt, locale),
                b: (chunks) => (
                  <strong className="font-extrabold text-[#0F172A]">
                    {chunks}
                  </strong>
                ),
              })
            : membershipPending
              ? t("membershipPending", {
                  date: membershipPendingExpiresAt
                    ? formatDate(membershipPendingExpiresAt, locale)
                    : "—",
                })
              : t("membershipPrompt")}
        </p>
      </motion.div>

      {/* Membership belongs to the owner account, not an individual listing. */}
      <section className="flex flex-col gap-3 rounded-[18px] border border-[#DBEAFE] bg-[#F8FBFF] p-4 sm:flex-row sm:items-center sm:justify-between sm:rounded-[20px] sm:p-5">
        <div>
          <p className="text-base font-extrabold text-[#0F172A]">
            {membershipExpiresAt
              ? t("membershipActive")
              : membershipPending
                ? t("membershipAwaitingApproval")
                : t("membershipRequired")}
          </p>
          <p className="mt-1 text-sm font-medium text-[#64748B]">
            {membershipExpiresAt
              ? t("membershipExpires", {
                  date: formatDate(membershipExpiresAt, locale),
                })
              : membershipPending
                ? t("membershipPending", {
                    date: membershipPendingExpiresAt
                      ? formatDate(membershipPendingExpiresAt, locale)
                      : "—",
                  })
                : t("membershipPrompt")}
          </p>
          {membershipUpcoming && (
            <p className="mt-1 text-sm font-semibold text-[#15803D]">
              {t("membershipUpcoming", {
                start: formatDate(membershipUpcoming.startsAt, locale),
                end: formatDate(membershipUpcoming.expiresAt, locale),
              })}
            </p>
          )}
          {membershipPending &&
            membershipPendingStartsAt &&
            membershipPendingExpiresAt && (
              <p className="mt-1 text-sm font-semibold text-[#B45309]">
                {t("membershipPendingPeriod", {
                  start: formatDate(membershipPendingStartsAt, locale),
                  end: formatDate(membershipPendingExpiresAt, locale),
                })}
              </p>
            )}
        </div>
        <button
          type="button"
          onClick={() => setPaymentModalOpen(true)}
          disabled={membershipPending || !canBuyMembership}
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#94A3B8] sm:w-auto"
        >
          <CreditCard className="h-4 w-4" />
          {membershipPending
            ? t("awaitingApproval")
            : membershipExpiresAt
              ? canBuyMembership
                ? t("buyNextSeason")
                : t("seasonMembershipActive")
              : t("activateMembership")}
        </button>
      </section>

      {/* Stats */}
      <section>
        <h2 className="mb-3 text-[18px] font-extrabold text-[#64748B]">
          {t("mainIndicators")}
        </h2>
        <div
          data-testid="renter-stats-grid"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
        >
          <StatCard
            label={tShared("stats.views")}
            value={formatNumber(stats?.views_total ?? 0)}
            change={null}
            loading={loading}
            valueColor="accent"
            compactOnMobile
          />
          <StatCard
            label={tShared("stats.calls")}
            value={formatNumber(stats?.calls ?? 0)}
            change={null}
            loading={loading}
            valueColor="default"
            compactOnMobile
          />
          <StatCard
            label={t("smartMatchShort")}
            value={formatNumber(matchesCount)}
            change={null}
            loading={loading}
            valueColor="accent"
            compactOnMobile
          />
          <StatCard
            label={tShared("stats.spent")}
            value={formatGelAmount(Number(stats?.spent ?? 0))}
            change={null}
            loading={loading}
            valueColor="warning"
            compactOnMobile
          />
          <StatCard
            label={tShared("stats.favorites")}
            value={formatNumber(stats?.favorites_total ?? 0)}
            change={null}
            loading={loading}
            valueColor="success"
            compactOnMobile
          />
          <StatCard
            label={tShared("stats.revenue")}
            value={formatPrice(Number(stats?.revenue ?? 0))}
            change={null}
            loading={loading}
            valueColor="default"
            compactOnMobile
          />
        </div>
      </section>

      {/* My properties section */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[22px] font-black text-[#0F172A]">
              {t("myProperties")}
            </h2>
            <p className="mt-1 text-[12px] font-semibold text-[#64748B]">
              {t("activeCount", { count: activeCount })}
            </p>
          </div>
          <Link
            href="/create/rental"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[#2563EB] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#1D4ED8] sm:gap-1.5 sm:border sm:border-[#E2E8F0] sm:bg-white sm:px-4 sm:text-[13px] sm:text-[#0F172A] sm:hover:border-[#2563EB] sm:hover:bg-white sm:hover:text-[#2563EB]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            {t("newProperty")}
          </Link>
        </div>

        <div className="mt-4 space-y-4">
          {loading &&
            Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="rounded-[20px] border border-[#EEF1F4] bg-white p-5 shadow-[0px_1px_3px_rgba(0,0,0,0.04)]"
              >
                <div className="flex gap-4">
                  <Skeleton className="h-[88px] w-[88px] rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              </div>
            ))}

          {!loading &&
            properties.map((property) => {
              const isBlocked =
                property.status === "blocked" || property.status === "draft";
              const statusKey = property.status ?? "draft";
              return (
                <PropertyRow
                  key={property.id}
                  property={property}
                  statusKey={statusKey}
                  isBlocked={isBlocked}
                  hasMembership={Boolean(membershipExpiresAt)}
                  membershipPending={membershipPending}
                  onMembership={() => setPaymentModalOpen(true)}
                  onOpenTier={(tier) =>
                    setPickerModal({ open: true, tier, listingId: property.id })
                  }
                  onDelete={() =>
                    setDeleteTarget({
                      kind: "property",
                      id: property.id,
                      title: property.title,
                    })
                  }
                />
              );
            })}

          {!loading && properties.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E2E8F0] bg-white py-14 text-center">
              <AlertTriangle className="h-10 w-10 text-[#94A3B8]" />
              <p className="mt-3 text-sm font-medium text-[#64748B]">
                {t("noProperties")}
              </p>
              <Link
                href="/create/rental"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-[13px] font-bold text-white hover:bg-[#1E40AF]"
              >
                <Plus className="h-4 w-4" />
                {t("newProperty")}
              </Link>
            </div>
          )}
        </div>
      </motion.section>

      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        membershipExpiresAt={membershipExpiresAt}
        membershipPending={membershipPending}
        membershipPendingStartsAt={membershipPendingStartsAt}
        membershipPendingExpiresAt={membershipPendingExpiresAt}
        membershipCovered={membershipCovered}
        walletBalance={walletBalance}
        plans={membershipPlans}
        onPurchased={async () => {
          const data = await loadRenterOverview(supabase, userId);
          setProfile(data.profile);
          setProperties(data.properties);
          setStats(data.stats);
          setWalletBalance(data.walletBalance);
          setMembershipExpiresAt(data.membershipExpiresAt);
          setMembershipPending(data.membershipPending);
          setMembershipPendingExpiresAt(data.membershipPendingExpiresAt);
          setMembershipPendingStartsAt(data.membershipPendingStartsAt);
          setMembershipUpcoming(data.membershipUpcoming);
          setMembershipCovered(data.membershipCovered);
          setMembershipPlans(data.membershipPlans);
        }}
      />

      <VipInfoModal
        isOpen={vipModal.open}
        onClose={() => setVipModal((p) => ({ ...p, open: false }))}
        tier={vipModal.tier}
      />

      <PackagePromotionPicker
        isOpen={pickerModal.open}
        onClose={() => setPickerModal((p) => ({ ...p, open: false }))}
        tier={pickerModal.tier}
        selectedListingId={pickerModal.listingId}
        listings={properties.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: p.location ?? undefined,
          photoUrl: (p.photos ?? [])[0] ?? null,
          isForSale: p.is_for_sale ?? false,
          price: (p.is_for_sale ? p.sale_price : p.price_per_night) ?? null,
          standardVipDisabled: isSuperVipActive(
            p.is_super_vip,
            p.vip_expires_at,
          ),
          notLive: p.status !== "active",
        }))}
        target="property"
        onPurchased={async () => {
          const data = await loadRenterOverview(supabase, userId);
          setProfile(data.profile);
          setProperties(data.properties);
          setStats(data.stats);
          // The membership dialog reads this; it stayed at the pre-purchase amount.
          setWalletBalance(data.walletBalance);
        }}
      />

      <DeleteListingDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(id) => {
          setProperties((prev) => prev.filter((p) => p.id !== id));
          void loadRenterOverview(supabase, userId).then((data) => {
            setProperties(data.properties);
            setStats(data.stats);
          });
        }}
      />
    </div>
  );
}

function PropertyRow({
  property,
  statusKey,
  isBlocked,
  hasMembership,
  membershipPending,
  onMembership,
  onOpenTier,
  onDelete,
}: {
  property: Property;
  statusKey: string;
  isBlocked: boolean;
  hasMembership: boolean;
  membershipPending: boolean;
  onMembership: () => void;
  onOpenTier: (tier: VipInfoTier) => void;
  onDelete: () => void;
}) {
  const t = useTranslations("RenterDashboard");
  const tShared = useTranslations("DashboardShared");
  const tAnalytics = useTranslations("DashboardShared.analytics");
  const locale = useLocale();
  const photo = (property.photos ?? [])[0];
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const analyticsPanelId = `analytics-panel-${property.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      data-testid="renter-property-card"
      data-listing-id={property.id}
      className={`rounded-[20px] border bg-white p-3 shadow-[0px_1px_3px_rgba(0,0,0,0.04)] sm:p-5 ${
        isBlocked ? "border-dashed border-[#FCA5A5]" : "border-[#EEF1F4]"
      }`}
    >
      <div className="flex items-start gap-3 sm:items-center sm:gap-4">
        {/* Thumbnail */}
        <div
          className={`relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl ${
            isBlocked
              ? "border border-dashed border-[#FCA5A5] bg-[#FEF2F2]"
              : "bg-[#F8FAFC]"
          }`}
        >
          {isBlocked ? (
            <div className="flex h-full w-full items-center justify-center">
              <AlertTriangle className="h-7 w-7 text-[#EF4444]" />
            </div>
          ) : photo ? (
            <Image
              src={photo}
              alt={property.title}
              fill
              sizes="88px"
              className="object-cover"
            />
          ) : null}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-extrabold text-[#0F172A]">
            {property.title}
          </h3>
          <ListingPromotionBadges
            className="mt-1"
            isVip={property.is_vip}
            isSuperVip={property.is_super_vip}
            vipExpiresAt={property.vip_expires_at}
            discountPercent={property.discount_percent}
            discountExpiresAt={property.discount_expires_at}
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#94A3B8]">
            {property.is_for_sale ? (
              <span className="rounded-md bg-[#FFEDD5] px-2 py-0.5 font-bold text-[#EA580C]">
                {t("forSale")}
              </span>
            ) : (
              <span className="rounded-md bg-[#DBEAFE] px-2 py-0.5 font-bold text-[#2563EB]">
                {t("forRent")}
              </span>
            )}
            <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 font-bold text-[#16A34A]">
              {t("idPrefix")} {property.listing_number}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${statusDotColor[statusKey] ?? ""}`}
              />
              <span
                className={`text-[11px] font-bold ${statusTextColor[statusKey] ?? ""}`}
              >
                {statusLabelKeys[statusKey]
                  ? t(statusLabelKeys[statusKey])
                  : statusKey}
              </span>
            </span>
            {!isBlocked && (
              <span>
                {t("viewsLabel")} {formatViews(property.views_count ?? 0)}
              </span>
            )}
            {property.created_at && (
              <span>
                {t("dateLabel")} {formatDateShort(property.created_at, locale)}
              </span>
            )}
            <OwnershipStatusChip
              kind="property"
              id={property.id}
              blocked={property.status === "blocked"}
            />
          </div>
        </div>

        {/* Desktop actions */}
        <div className="hidden shrink-0 flex-wrap gap-2 sm:flex">
          {!isBlocked && (
            <button
              type="button"
              onClick={onMembership}
              disabled={hasMembership || membershipPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[12px] font-bold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
            >
              <CreditCard className="h-3.5 w-3.5" />
              {hasMembership
                ? t("seasonMembershipActive")
                : membershipPending
                  ? t("awaitingApproval")
                  : t("pay")}
            </button>
          )}
          <a
            href={propertyViewUrl(property, { preview: true })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[12px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            <Eye className="h-3.5 w-3.5" />
            {t("view")}
          </a>
          <Link
            href={`/create/rental?edit=${property.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[12px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            <Pencil className="h-3.5 w-3.5" />
            {t("edit")}
          </Link>
          {!isBlocked && (
            <button
              type="button"
              aria-expanded={analyticsOpen}
              aria-controls={analyticsPanelId}
              onClick={() => setAnalyticsOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[12px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {tAnalytics("button")}
            </button>
          )}
          <DeleteListingButton onClick={onDelete} />
        </div>
      </div>

      {/* Compact phone actions */}
      <div
        data-testid="renter-mobile-actions"
        className={`mt-3 grid gap-2 border-t border-[#F1F5F9] pt-3 sm:hidden ${
          isBlocked
            ? "grid-cols-[repeat(2,minmax(0,1fr))_auto]"
            : "grid-cols-[repeat(4,minmax(0,1fr))_auto]"
        }`}
      >
        {!isBlocked && (
          <button
            type="button"
            onClick={onMembership}
            disabled={hasMembership || membershipPending}
            className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-1.5 text-[11px] font-bold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
          >
            <CreditCard className="size-3.5 shrink-0" />
            <span className="truncate">
              {hasMembership
                ? t("seasonMembershipActive")
                : membershipPending
                  ? t("awaitingApproval")
                  : t("pay")}
            </span>
          </button>
        )}
        <a
          href={propertyViewUrl(property, { preview: true })}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-1.5 text-[11px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <Eye className="size-3.5 shrink-0" />
          <span className="truncate">{t("view")}</span>
        </a>
        <Link
          href={`/create/rental?edit=${property.id}`}
          className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-1.5 text-[11px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
        >
          <Pencil className="size-3.5 shrink-0" />
          <span className="truncate">{t("edit")}</span>
        </Link>
        {!isBlocked && (
          <button
            type="button"
            aria-expanded={analyticsOpen}
            aria-controls={analyticsPanelId}
            onClick={() => setAnalyticsOpen((v) => !v)}
            className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-1.5 text-[11px] font-bold text-[#64748B] transition-colors hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            <BarChart3 className="size-3.5 shrink-0" />
            <span className="truncate">{tAnalytics("button")}</span>
          </button>
        )}
        <DeleteListingButton onClick={onDelete} />
      </div>

      {analyticsOpen && (
        <motion.div
          id={analyticsPanelId}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <ListingAnalyticsPanel
            listingId={property.id}
            listingType="property"
          />
        </motion.div>
      )}

      {/* Promo tier row */}
      {!isBlocked && (
        <div className="mt-3 border-t border-[#F1F5F9] pt-3 sm:mt-4 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:pt-4">
          <span className="mb-2 block text-[12px] font-semibold text-[#64748B] sm:mb-0 sm:mr-auto">
            {t("adPromotion")}
          </span>
          <div
            data-testid="renter-mobile-promotions"
            className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
          >
            <button
              type="button"
              onClick={() => onOpenTier("super-vip")}
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-1.5 text-[10px] font-black uppercase tracking-tight text-[#EA580C] transition-colors hover:bg-[#FFEDD5] sm:min-h-0 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-[11px] sm:tracking-wide"
            >
              <Rocket className="size-3 shrink-0" />
              <span className="truncate">SUPER VIP</span>
            </button>
            <button
              type="button"
              disabled={isSuperVipActive(
                property.is_super_vip,
                property.vip_expires_at,
              )}
              onClick={() => onOpenTier("vip")}
              title={
                isSuperVipActive(property.is_super_vip, property.vip_expires_at)
                  ? tShared("superVipBlocksVip")
                  : undefined
              }
              aria-label={
                isSuperVipActive(property.is_super_vip, property.vip_expires_at)
                  ? `VIP — ${tShared("superVipBlocksVip")}`
                  : "VIP"
              }
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-[#FBCFE8] bg-[#FCE7F3] px-1.5 text-[10px] font-black uppercase tracking-tight text-[#BE185D] transition-colors hover:bg-[#FBCFE8] disabled:cursor-not-allowed disabled:opacity-40 disabled:saturate-0 sm:min-h-0 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-[11px] sm:tracking-wide"
            >
              <Zap className="size-3 shrink-0" />
              VIP
            </button>
            <button
              type="button"
              onClick={() => onOpenTier("discount")}
              className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-[#86EFAC] bg-[#DCFCE7] px-1.5 text-[10px] font-black text-[#15803D] transition-colors hover:bg-[#BBF7D0] sm:min-h-0 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-[11px]"
            >
              <Percent className="size-3 shrink-0" />
              <span className="truncate">{t("discount")}</span>
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
