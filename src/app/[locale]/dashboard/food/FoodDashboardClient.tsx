"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { BookOpen, Eye, Heart, Phone, Clock, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { useRealtimeSubscription } from "@/lib/hooks/useRealtime";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, formatNumber } from "@/lib/utils/format";
import ListingActions from "@/components/dashboard/ListingActions";
import DeleteListingDialog, {
  DeleteListingButton,
  type DeleteTarget,
} from "@/components/dashboard/DeleteListingDialog";
import PackagePromotionPicker from "@/components/dashboard/PackagePromotionPicker";
import ListingPromotionBadges from "@/components/dashboard/ListingPromotionBadges";
import type { VipInfoTier } from "@/components/renter/VipInfoModal";
import { serviceViewUrl, serviceEditUrl } from "@/lib/utils/listingUrls";
import type { Tables } from "@/lib/types/database";
import { isSuperVipActive } from "@/lib/utils/pricing";
import { loadFoodData, type FoodData, type OwnerStats } from "./loadData";
import ListingNumber from "@/components/shared/ListingNumber";

type Service = Tables<"services">;

export default function FoodDashboardClient({
  userId,
  initial,
}: {
  userId: string;
  initial: FoodData;
}) {
  const t = useTranslations("FoodDashboard");
  const tShared = useTranslations("DashboardShared");
  const supabase = createClient();

  // Seeded from the server render — content is present on first paint, so there
  // is no loading skeleton on initial load. Realtime updates refresh silently.
  const [loading] = useState(false);
  const [restaurant, setRestaurant] = useState<Service | null>(
    initial.restaurant,
  );
  const [published, setPublished] = useState(
    initial.restaurant?.status === "active",
  );
  const [pickerModal, setPickerModal] = useState<{
    open: boolean;
    tier: VipInfoTier;
    /** Listing whose row button opened the picker (preselected). */
    listingId?: string;
  }>({ open: false, tier: "super-vip" });
  const [kpis, setKpis] = useState<OwnerStats | null>(initial.kpis);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Live: restaurant status changes refresh without reload.
  useRealtimeSubscription(
    [
      {
        table: "services",
        event: "*",
        filter: `owner_id=eq.${userId}`,
        handler: () => void loadFoodData(supabase, userId).then(apply),
      },
    ],
    { enabled: true, channelName: "food-dashboard-rt" },
  );

  function apply(data: FoodData) {
    if (data.restaurant) {
      setRestaurant(data.restaurant);
      setPublished(data.restaurant.status === "active");
    }
    setKpis(data.kpis);
  }

  async function togglePublished() {
    if (!restaurant) return;
    const next = !published;
    setPublished(next);
    await supabase
      .from("services")
      .update({ status: next ? "active" : "draft" })
      .eq("id", restaurant.id);
  }

  const name = restaurant?.title ?? tShared("defaultRestaurant");
  const views = restaurant?.views_count ?? 0;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-[36px] font-black leading-[44px] text-[#0F172A]">
            {name}
          </h1>
          <p className="mt-1 flex items-center gap-3 text-[13px] font-medium text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {tShared("views", { count: views })}
            </span>
            <ListingNumber value={restaurant?.listing_number} />
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={published}
          onClick={togglePublished}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 text-[12px] font-bold text-[#0F172A] transition-colors"
        >
          <span
            className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
            style={{ backgroundColor: published ? "#10B981" : "#E2E8F0" }}
          >
            <span
              className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              style={{
                transform: published ? "translateX(18px)" : "translateX(2px)",
              }}
            />
          </span>
          <span className={published ? "text-[#10B981]" : "text-[#64748B]"}>
            {published ? tShared("published") : tShared("paused")}
          </span>
        </button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 text-[#F97316]">
            <Eye className="h-4 w-4" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              {tShared("stats.views")}
            </p>
          </div>
          {loading ? (
            <Skeleton className="mt-3 h-8 w-24" />
          ) : (
            <p className="mt-3 text-[32px] font-black leading-[36px] text-[#F97316]">
              {formatNumber(kpis?.views_total ?? 0)}
            </p>
          )}
        </div>
        <div className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 text-[#2563EB]">
            <BookOpen className="h-4 w-4" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              {tShared("stats.menuViews")}
            </p>
          </div>
          {loading ? (
            <Skeleton className="mt-3 h-8 w-24" />
          ) : (
            <p className="mt-3 text-[32px] font-black leading-[36px] text-[#2563EB]">
              {formatNumber(kpis?.menu_views_total ?? 0)}
            </p>
          )}
        </div>
        <div className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 text-[#EF4444]">
            <Heart className="h-4 w-4" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              {tShared("stats.favorites")}
            </p>
          </div>
          {loading ? (
            <Skeleton className="mt-3 h-8 w-24" />
          ) : (
            <p className="mt-3 text-[32px] font-black leading-[36px] text-[#EF4444]">
              {formatNumber(kpis?.favorites_total ?? 0)}
            </p>
          )}
        </div>
        <div className="rounded-[20px] border border-[#EEF1F4] bg-white p-6 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 text-[#10B981]">
            <Phone className="h-4 w-4" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              {tShared("stats.callsShort")}
            </p>
          </div>
          {loading ? (
            <Skeleton className="mt-3 h-8 w-24" />
          ) : (
            <p className="mt-3 text-[32px] font-black leading-[36px] text-[#10B981]">
              {formatNumber(kpis?.calls ?? 0)}
            </p>
          )}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        data-listing-id={restaurant?.id}
        className="rounded-[20px] border border-[#EEF1F4] bg-white p-5 shadow-[0px_4px_12px_rgba(0,0,0,0.02)]"
      >
        <h2 className="text-[15px] font-black text-[#0F172A]">
          {t("myListing")}
        </h2>
        {restaurant && (
          <ListingPromotionBadges
            className="mt-2"
            isVip={restaurant.is_vip}
            isSuperVip={restaurant.is_super_vip}
            vipExpiresAt={restaurant.vip_expires_at}
          />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#64748B]">
            <Clock className="h-4 w-4 text-[#2563EB]" />
            <span>{t("operatingHours")}</span>
            <span className="font-bold text-[#0F172A]">
              {restaurant?.operating_hours ?? tShared("notSpecified")}
            </span>
          </div>
          {restaurant?.price != null && (
            <>
              <span
                aria-hidden
                className="hidden h-5 w-px bg-[#E2E8F0] sm:block"
              />
              <div className="text-[13px] font-medium text-[#64748B]">
                {t("avgPrice")}{" "}
                <span className="font-bold text-[#0F172A]">
                  {formatPrice(Number(restaurant.price))}
                </span>
              </div>
            </>
          )}
        </div>
        {restaurant && (
          <ListingActions
            className="mt-5 border-t border-[#F1F5F9] pt-4"
            viewUrl={serviceViewUrl(restaurant, { preview: true })}
            editUrl={serviceEditUrl(restaurant)}
            // Restaurants make no discounts (C21): VIP and SUPER VIP only.
            hideDiscount
            onPromote={(tier) =>
              setPickerModal({ open: true, tier, listingId: restaurant.id })
            }
            standardVipDisabled={isSuperVipActive(
              restaurant.is_super_vip,
              restaurant.vip_expires_at,
            )}
          >
            <DeleteListingButton
              onClick={() =>
                setDeleteTarget({
                  kind: "service",
                  id: restaurant.id,
                  title: restaurant.title,
                })
              }
            />
          </ListingActions>
        )}
        {!restaurant && (
          <Link
            href="/create/food"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13px] font-bold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            {tShared("add")}
          </Link>
        )}
      </motion.div>

      <PackagePromotionPicker
        isOpen={pickerModal.open}
        onClose={() => setPickerModal((p) => ({ ...p, open: false }))}
        tier={pickerModal.tier}
        selectedListingId={pickerModal.listingId}
        flat
        listings={
          restaurant
            ? [
                {
                  id: restaurant.id,
                  title: restaurant.title,
                  subtitle: restaurant.location ?? undefined,
                  photoUrl: (restaurant.photos ?? [])[0] ?? null,
                  badgeLabel: tShared("foodBadge"),
                  badgeColor: "blue",
                  standardVipDisabled: isSuperVipActive(
                    restaurant.is_super_vip,
                    restaurant.vip_expires_at,
                  ),
                  notLive: restaurant.status !== "active",
                },
              ]
            : []
        }
        target="service"
        onPurchased={() => loadFoodData(supabase, userId).then(apply)}
      />

      <DeleteListingDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => {
          // apply() keeps the current card when it gets no restaurant, so
          // clear it first; an older listing takes its place if there is one.
          setRestaurant(null);
          setPublished(false);
          void loadFoodData(supabase, userId).then(apply);
        }}
      />
    </div>
  );
}
