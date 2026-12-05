import "server-only";
import type { createServiceClient } from "@/lib/supabase/admin";
import { parseStorageObjectUrl } from "@/lib/utils/photos";

type ServiceClient = ReturnType<typeof createServiceClient>;

// Every landing-media column (C5): a file one of them still names stays.
const LANDING_MEDIA_REFS = [
  ["landing_banners", "image_url"],
  ["landing_banners", "video_url"],
  ["landing_banners", "video_poster_url"],
  ["ads", "banner_url"],
  ["blog_posts", "image_url"],
  ["blog_posts", "video_url"],
  ["blog_posts", "video_poster_url"],
  ["blog_posts", "content"],
  ["blog_posts", "content_en"],
  ["blog_posts", "content_ru"],
] as const;

// The shape MediaUploader's signed upload writes: `<folder>/<uuid>.<ext>`.
const UPLOAD_PATH = {
  banner: /^banner\/[0-9a-f-]{36}\.[a-z0-9]+$/,
  ads: /^ads\/[0-9a-f-]{36}\.[a-z0-9]+$/,
} as const;

/**
 * Best-effort removal of the landing-media files an admin banner or ad edit
 * replaced, once the row was written. MediaUploader keeps a saved row's file
 * while the edit is open (it can be cancelled, C5), so the old file goes here
 * after the write, like the blog route's own cleanup (plus a reference check). Only this folder's uploads
 * (`landing-media/<folder>/…`, what MediaUploader kind="<folder>" writes), and
 * only a file no banner, ad or blog post names any more; any failed read keeps
 * the file. Never throws.
 */
export async function removeReplacedLandingMedia(
  db: ServiceClient,
  folder: "banner" | "ads",
  urls: (string | null | undefined)[],
): Promise<void> {
  try {
    const paths: string[] = [];
    for (const url of new Set(urls)) {
      if (!url) continue;
      const parsed = parseStorageObjectUrl(url);
      // Only an upload of this folder (UPLOAD_PATH): anything else stays.
      if (
        !parsed?.sameOrigin ||
        parsed.bucket !== "landing-media" ||
        !UPLOAD_PATH[folder].test(parsed.path)
      ) {
        continue;
      }
      // By path, not by the URL's spelling: a row naming the same file
      // through another host, a normalised URL or with a query still keeps it.
      const reads = await Promise.all(
        LANDING_MEDIA_REFS.map(([table, column]) =>
          db
            .from(table)
            .select("id", { count: "exact", head: true })
            .like(column, `%/landing-media/${parsed.path}%`),
        ),
      );
      if (reads.every(({ error, count }) => !error && count === 0)) {
        paths.push(parsed.path);
      }
    }
    if (paths.length === 0) return;
    const { error } = await db.storage.from("landing-media").remove(paths);
    if (error) console.warn(`${folder} media cleanup failed`, error.message);
  } catch (error) {
    console.warn(
      `${folder} media cleanup failed`,
      error instanceof Error ? error.message : error,
    );
  }
}
