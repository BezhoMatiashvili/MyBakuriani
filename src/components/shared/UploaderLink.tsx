"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ListingUploader } from "@/lib/data/uploaderListings";
import { uploaderPath } from "@/lib/uploader-listings";

/**
 * An uploader's name on a listing detail page as "ბეჟო (3)": a link to every
 * public listing of theirs, with how many there are (C68). Without an uploader
 * (preview path, a failed read) it is the plain name, as before.
 */
export default function UploaderLink({
  uploader,
  children,
}: {
  uploader?: ListingUploader | null;
  children: ReactNode;
}) {
  const t = useTranslations("Shared");
  if (!uploader) return <>{children}</>;
  return (
    <Link
      href={uploaderPath(uploader.ownerId)}
      title={t("uploaderListings")}
      className="underline-offset-2 hover:underline"
    >
      {children} ({uploader.count})
    </Link>
  );
}
