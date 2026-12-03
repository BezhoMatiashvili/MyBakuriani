"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ownerListingsPath } from "@/lib/admin-listing-search";

/**
 * A listing owner's name as a link to everything that owner uploaded (the
 * admin Listings page, narrowed to them). Without an id it stays plain text.
 *
 * It sits inside clickable rows whose handlers also take Enter and Space (and
 * call preventDefault), so the link stops both the click and the key press.
 */
export default function OwnerLink({
  ownerId,
  children,
}: {
  ownerId: string | null | undefined;
  children: ReactNode;
}) {
  const t = useTranslations("AdminShared");
  if (!ownerId) return <>{children}</>;
  return (
    <Link
      href={ownerListingsPath(ownerId)}
      title={t("ownerListingsLink")}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className="underline-offset-2 hover:text-[#2563EB] hover:underline"
    >
      {children}
    </Link>
  );
}
