"use client";

import { useRouter } from "@/i18n/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Clock,
  BadgeCheck,
  ChevronRight,
  Eye,
  Languages,
  MapPin,
  Share2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { CallButton } from "@/components/shared/CallButton";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { ShareMenu } from "@/components/shared/ShareMenu";
import { formatPrice } from "@/lib/utils/format";
import { useMoney } from "@/lib/currency/client";
import { enterUp } from "@/lib/utils/enterAnimation";
import { applyDiscount, isDiscountActive } from "@/lib/utils/pricing";
import { useListingViewCount } from "@/lib/hooks/useListingViewCount";
import { MobileStickyCTA } from "@/components/shared/MobileStickyCTA";
import { OwnershipVerifiedBadge } from "@/components/shared/OwnershipVerifiedBadge";
import ZoneLocationLink from "@/components/maps/ZoneLocationLink";
import {
  optionKeyFor,
  priceUnitPathFor,
  type OptionGroup,
} from "@/lib/constants/listing-options";
import type { Tables } from "@/lib/types/database";
import type { ListingUploader } from "@/lib/data/uploaderListings";
import UploaderLink from "@/components/shared/UploaderLink";
import PendingReviewBanner from "@/components/listing/PendingReviewBanner";
import {
  previewContactPhone,
  previewContactWhatsapp,
} from "@/lib/utils/preview-contact";

type ServiceWithOwner = Tables<"services"> & {
  profiles: Tables<"profiles"> | null;
  has_whatsapp?: boolean;
  /** Ownership badge (C39); absent on base-table preview reads. */
  ownership_verified?: boolean;
};

interface Props {
  service: ServiceWithOwner;
  isMock?: boolean;
  isPending?: boolean;
  /** The provider's public listings (C68); absent on the preview path. */
  uploader?: ListingUploader | null;
}

export default function ServiceDetailClient({
  service,
  isMock = false,
  isPending = false,
  uploader = null,
}: Props) {
  const router = useRouter();
  const t = useTranslations("ServiceDetail");
  const tShared = useTranslations("Shared");
  const tShare = useTranslations("ShareListing");
  const tCard = useTranslations("ServiceCard");
  const tOpts = useTranslations("ListingOptions");
  const money = useMoney();
  // Translates a stored DB option value; falls through to the raw value for
  // custom/free-text entries.
  const optionLabel = (group: OptionGroup, value: string | null) => {
    const key = optionKeyFor(group, value);
    return key ? tOpts(`${group}.${key}`) : value;
  };
  const priceUnitPath = priceUnitPathFor(service.price_unit);
  const discountActive = isDiscountActive(
    service.discount_percent,
    service.discount_expires_at,
  );
  // Unrounded: a price in the visitor's currency (C55) is converted from it;
  // the lari text keeps rounding to whole lari.
  const discountedPrice =
    service.price != null
      ? applyDiscount(
          service.price,
          service.discount_percent,
          service.discount_expires_at,
        )
      : null;
  const displayPrice =
    discountedPrice != null ? Math.round(discountedPrice) : null;
  // /create/service stores either an experienceOptions label or "N წელი".
  const experienceLabel = (() => {
    const value = service.experience_required;
    if (!value) return null;
    const key = optionKeyFor("experienceOptions", value);
    if (key) return tOpts(`experienceOptions.${key}`);
    const years = value.match(/^(\d+)\s*წელი$/u);
    return years ? t("experienceYears", { count: Number(years[1]) }) : value;
  })();
  const owner = service.profiles;
  // The listing's own profile photo (/create/service stores it as photos[0],
  // the /services card shows it); the account avatar is only the fallback.
  const profilePhoto = service.photos?.[0] ?? owner?.avatar_url ?? null;
  const providerName =
    service.provider_name ?? owner?.display_name ?? t("providerFallback");
  const categoryLabel = tCard.has(`categories.${service.category}`)
    ? tCard(`categories.${service.category}`)
    : service.category;

  const views = useListingViewCount(
    "service",
    service.id,
    service.views_count,
    !isMock,
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-[calc(var(--mobile-detail-clearance)+env(safe-area-inset-bottom))] sm:py-8 lg:pb-8">
      {isPending && <PendingReviewBanner />}
      {/* Breadcrumb */}
      <nav
        style={enterUp()}
        className="mb-4 flex items-center gap-1.5 text-[12px] text-[#94A3B8]"
      >
        <span>{t("breadcrumbRoot")}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#64748B]">{categoryLabel}</span>
      </nav>

      <div style={enterUp()} className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-[#64748B] transition-colors hover:text-[#1E293B]"
        >
          <ArrowLeft className="h-4 w-4" />
          {tShared("back")}
        </button>
        <ShareMenu className="flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-2 text-[13px] font-bold text-[#64748B] transition-colors hover:bg-[#F8FAFC]">
          <Share2 className="h-4 w-4" />
          {tShare("label")}
        </ShareMenu>
      </div>

      {/* Title */}
      <div style={enterUp(0.15)}>
        <h1 className="text-[28px] font-black leading-[34px] text-[#1E293B] sm:text-[36px] sm:leading-[44px]">
          {service.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px] text-[#64748B]">
          <span className="flex items-center gap-3 font-medium">
            <span className="relative size-12 shrink-0 overflow-hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC]">
              {profilePhoto ? (
                <Image
                  src={profilePhoto}
                  alt={providerName}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-[16px] font-bold text-[#94A3B8]">
                  {owner?.display_name?.charAt(0) ?? t("providerInitial")}
                </span>
              )}
            </span>
            <UploaderLink uploader={uploader}>{providerName}</UploaderLink>
            {owner?.is_verified && (
              <BadgeCheck className="h-4 w-4 text-[#2563EB]" />
            )}
          </span>
          {service.service_field && (
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[13px] font-semibold text-[#2563EB]">
              {optionLabel("serviceSpheres", service.service_field)}
            </span>
          )}
          <span className="flex items-center gap-1.5 font-medium">
            <Eye className="h-4 w-4" />
            {tShared("views", { count: views })}
          </span>
          {service.listing_number ? (
            <span className="font-medium">
              {tShared("listingId", { id: String(service.listing_number) })}
            </span>
          ) : null}
        </div>
        {service.ownership_verified === true && (
          <OwnershipVerifiedBadge variant="detail" className="mt-3" />
        )}
      </div>

      {/* Description */}
      {service.description && (
        <div style={enterUp(0.2)} className="mt-8">
          <h2 className="mb-3 text-[20px] font-black leading-[30px] text-[#0F172A]">
            {t("about")}
          </h2>
          <p className="whitespace-pre-line text-[15px] font-medium leading-[27px] text-[#475569]">
            {service.description}
          </p>
        </div>
      )}

      {/* Stats grid */}
      <div
        style={enterUp(0.25)}
        className="mt-8 grid grid-cols-2 gap-4 rounded-[20px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:grid-cols-4"
      >
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-[#94A3B8]">
            <MapPin className="h-3.5 w-3.5" />
            {t("coverageArea")}
          </span>
          <ZoneLocationLink
            location={
              // /create/service stores a comma-joined list of coverageZones labels.
              service.location
                ?.split(", ")
                .map((zone) => optionLabel("coverageZones", zone))
                .join(", ") ?? t("bakuriani")
            }
            className="text-[15px] font-black text-[#1E293B]"
            prefix=""
            showIcon={false}
          />
        </div>
        {service.languages && service.languages.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-[#94A3B8]">
              <Languages className="h-3.5 w-3.5" />
              {t("languages")}
            </span>
            <span className="text-[15px] font-black text-[#1E293B]">
              {service.languages
                .map((lang) => optionLabel("languages", lang))
                .join(", ")}
            </span>
          </div>
        )}
        {service.schedule && (
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-[#94A3B8]">
              <Clock className="h-3.5 w-3.5" />
              {t("schedule")}
            </span>
            <span className="text-[15px] font-black text-[#1E293B]">
              {service.schedule}
            </span>
          </div>
        )}
        {service.experience_required && (
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-[#94A3B8]">
              <BadgeCheck className="h-3.5 w-3.5" />
              {t("experience")}
            </span>
            <span className="text-[15px] font-black text-[#1E293B]">
              {experienceLabel}
            </span>
          </div>
        )}
      </div>

      {/* Verified specialist callout */}
      {owner?.is_verified && (
        <div
          style={enterUp(0.3)}
          className="mt-6 flex items-start gap-4 rounded-[20px] border border-[#DBEAFE] bg-[#F0F7FF] p-6"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-white">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-[15px] font-black text-[#1E293B]">
              {t("verifiedTitle")}
            </h3>
            <p className="mt-1 text-[13px] leading-[20px] text-[#64748B]">
              {t("verifiedBody")}
            </p>
          </div>
        </div>
      )}

      {/* Price + CTA row */}
      <div
        style={enterUp(0.35)}
        id="contact-sidebar"
        className="mt-8 flex flex-col items-stretch justify-between gap-4 rounded-[20px] border border-[#E2E8F0] bg-white p-6 sm:flex-row sm:items-center"
      >
        {service.price != null && (
          <div className="flex items-baseline">
            {discountActive && (
              <span className="mr-2 text-sm font-bold text-[#94A3B8] line-through">
                {money.format(service.price, "GEL", formatPrice(service.price))}
              </span>
            )}
            <span className="text-[28px] font-black leading-[32px] text-[#1E293B]">
              {money.format(
                discountedPrice!,
                "GEL",
                formatPrice(displayPrice!),
              )}
            </span>
            {service.price_unit && (
              <span className="ml-1 text-sm text-[#94A3B8]">
                / {priceUnitPath ? tOpts(priceUnitPath) : service.price_unit}
              </span>
            )}
          </div>
        )}
        <div className="flex items-center gap-3">
          <WhatsAppButton
            hasWhatsApp={service.has_whatsapp ?? false}
            whatsapp={previewContactWhatsapp(service)}
            serviceId={service.id}
          />
          <CallButton
            phone={previewContactPhone(service)}
            className="flex-1 px-8 sm:flex-none"
            label={tCard("call")}
            alwaysShowLabel
            serviceId={service.id}
          />
        </div>
      </div>

      {service.price != null && (
        <MobileStickyCTA
          primary={`${money.format(discountedPrice!, "GEL", formatPrice(displayPrice!))}${service.price_unit ? ` / ${priceUnitPath ? tOpts(priceUnitPath) : service.price_unit}` : ""}`}
          secondary={service.location ?? undefined}
          ctaLabel={tCard("call")}
          onClick={() =>
            document
              .getElementById("contact-sidebar")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          tone="contact"
        />
      )}
    </div>
  );
}
