// Permanent listing delete (C64): the shapes delete_listing() answers with and
// the two rules around them. Import-free: used by the dialog, the API route and
// scripts/unit/listing-delete.test.mjs.

export type ListingKind = "property" | "service";

export function isListingKind(value: string): value is ListingKind {
  return value === "property" || value === "service";
}

/** What a delete takes with it, from delete_listing()'s dry run. */
export interface DeleteImpact {
  bookings: number;
  upcomingBookings: number;
  /** Call-outs to this apartment still open. */
  openCallOuts: number;
  /** Open call-outs that picked this cleaning service. */
  openServiceCallOuts: number;
  jobApplications: number;
  promotion: boolean;
}

export interface DeleteListingResult {
  deleted: string;
  ownerId: string;
  /** Photo and menu URLs no remaining row names. */
  files: string[];
  cvPaths: string[];
}

export type DeleteWarning = {
  key:
    | "upcomingBookings"
    | "bookingHistory"
    | "openCallOuts"
    | "openServiceCallOuts"
    | "jobApplications"
    | "promotion";
  count: number;
};

/** Only the warnings that apply, most urgent first. */
export function deleteWarnings(impact: DeleteImpact): DeleteWarning[] {
  const all: DeleteWarning[] = [
    { key: "upcomingBookings", count: impact.upcomingBookings },
    { key: "bookingHistory", count: impact.bookings },
    { key: "openCallOuts", count: impact.openCallOuts },
    { key: "openServiceCallOuts", count: impact.openServiceCallOuts },
    { key: "jobApplications", count: impact.jobApplications },
    { key: "promotion", count: impact.promotion ? 1 : 0 },
  ];
  return all.filter((warning) => warning.count > 0);
}

const LISTING_FILE_BUCKETS = ["property-photos", "restaurant-menus"];

/**
 * Whether the URL spells the path the way it is stored. delete_listing() looks
 * for other uses of the raw text, so a URL that reaches a file only after
 * decoding ("%61bc.jpg", "x/../abc.jpg") could remove one still in use.
 */
export function isPlainFileUrl(
  url: string,
  file: { bucket: string; path: string },
): boolean {
  return url.split(/[?#]/)[0].endsWith(`/${file.bucket}/${file.path}`);
}

/**
 * Listing URL columns are typed by the owner, so a delete removes only files in
 * the listing owner's own folder: a pasted URL never removes someone else's.
 */
export function isOwnListingFile(
  file: { bucket: string; path: string },
  ownerId: string,
): boolean {
  return (
    LISTING_FILE_BUCKETS.includes(file.bucket) &&
    file.path.startsWith(`${ownerId}/`) &&
    !file.path.split("/").includes("..")
  );
}
