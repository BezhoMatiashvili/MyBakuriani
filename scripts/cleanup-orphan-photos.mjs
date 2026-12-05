#!/usr/bin/env node
/**
 * One-off / periodic sweep of orphaned uploads across every Storage bucket
 * that accepts client uploads — objects left behind when a saved photo/logo/
 * menu was removed or replaced (PhotoUploader and MediaUploader delete only a
 * file the same form uploaded; one loaded from a saved row stays, because the
 * live row keeps naming it until the edit is approved, C5/C14) or when a
 * publish failed after the upload already completed (e.g. the
 * notification-guard 403 regression).
 *
 * Buckets covered (see BUCKETS below) — all public, authenticated-user
 * uploads under a `<user-id>/...` top-level folder, per `supabase/migrations`:
 *   - property-photos  (listing photos, hotel rooms, construction updates,
 *                       menus; the columns of delete_listing's unused-file
 *                       test, C64; see BUCKETS)
 *   - logos            (organizations.logo_url, organizations.cover_url)
 *   - avatars          (profiles.avatar_url)
 *   - restaurant-menus (services.menu_url)
 * Every bucket also keeps what a pending content_change_requests edit names.
 *
 * Deliberately NOT covered — different addressing schemes that would need
 * bespoke (untested) reference logic rather than reuse of this script's
 * folder-per-user model:
 *   - landing-media       admin-only, folders are `banner|blog|ads`, not a
 *                         user id; referenced from landing_banners /
 *                         blog_posts / ad rows.
 *   - cv-documents        anonymous inserts allowed, referenced by a raw
 *                         storage path column (job_applications.cv_path),
 *                         not a public URL.
 *   - content-change-media its files are named only inside
 *                         content_change_requests jsonb of every status
 *                         (the edit history), not by a live column.
 *   - chat-media / product-images / service-photos  retired, private,
 *                         empty legacy buckets with no upload policy
 *                         (see 20260815121000_harden_legacy_storage_buckets.sql)
 *                         — nothing to orphan.
 *
 * SAFE by construction: only removes objects that are ALL of
 *   - matched by the bucket's `isCandidate` check (see BUCKETS),
 *   - older than 1 day (won't touch an in-progress upload session), and
 *   - not referenced by any of that bucket's declared DB columns.
 *
 * Dry-run by default. Pass --commit to actually delete via the Storage API
 * (direct DELETE on storage.objects is blocked by Supabase's protect_delete).
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     node scripts/cleanup-orphan-photos.mjs [--commit]
 */
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const COMMIT = process.argv.includes("--commit");
const CUTOFF = Date.now() - 24 * 60 * 60 * 1000;
// Storage `list()` pages both the top-level folders and each folder's files;
// neither call is allowed to stop at one page or a bucket with >1000 users,
// or a user with >100 uploads, silently drops the rest from the sweep.
const FOLDER_PAGE_SIZE = 1000;
const FILE_PAGE_SIZE = 100;
// Reference columns are read in id-keyed pages: one select stops at the API's
// max-rows, and the rows past it would look unreferenced (and be deleted).
const ROW_PAGE_SIZE = 1000;

if (!URL || !KEY) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
const db = createClient(URL, KEY, { auth: { persistSession: false } });

// Every referenced-URL column below stores the app's own public Storage URL
// (getPublicUrl() output), so a bucket-relative path can always be recovered
// by slicing after the `/<bucket>/` marker, regardless of which project
// origin the URL happens to be stale against.
// A value may also be a longer text naming several files (a blog post's HTML,
// a jsonb dump): every occurrence counts, both as the whole rest of the value
// (a plain URL, as before) and cut at the first character a URL cannot hold
// unencoded. Keeping an extra path only ever keeps a file.
function pathsFromUrls(urls, bucketId) {
  const out = new Set();
  const marker = `/${bucketId}/`;
  for (const u of urls) {
    if (typeof u !== "string") continue;
    for (let i = u.indexOf(marker); i >= 0; i = u.indexOf(marker, i + 1)) {
      const rest = u.slice(i + marker.length);
      out.add(rest);
      const cut = rest.match(/^[^\s"'<>()?#&`|]+/)?.[0];
      if (cut) out.add(cut);
      // …and without the punctuation a sentence may put after a URL.
      const bare = cut?.replace(/[.,;:!\]}]+$/, "");
      if (bare) out.add(bare);
    }
  }
  return out;
}

// Every string anywhere in a column value: text, text[] and jsonb alike
// (properties.hotel_rooms is [{ photos: [url] }]; a pending edit's
// proposed_values holds photos, hotel_rooms, menu_url, logo_url, ...).
function stringsIn(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) stringsIn(v, out);
  else if (value && typeof value === "object")
    for (const v of Object.values(value)) stringsIn(v, out);
  return out;
}

async function collectReferenced(bucketId, refs) {
  const referenced = new Set();
  for (const { table, column, status } of refs) {
    // Keyset paging by id survives any max-rows and rows deleted mid-run (an
    // offset would skip one).
    for (let after = null; ; ) {
      let query = db.from(table).select(`id, ${column}`);
      if (status) query = query.eq("status", status);
      if (after) query = query.gt("id", after);
      const { data, error } = await query.order("id").limit(ROW_PAGE_SIZE);
      if (error) throw error;
      if (!data.length) break;
      for (const row of data) {
        for (const p of pathsFromUrls(stringsIn(row[column]), bucketId)) {
          referenced.add(p);
        }
      }
      after = data[data.length - 1].id;
    }
  }
  return referenced;
}

// Every candidate file older than a day, whether referenced or not.
async function listCandidates(bucketId, isCandidate) {
  const candidates = [];
  let folderOffset = 0;
  for (;;) {
    const { data: entries, error: fErr } = await db.storage
      .from(bucketId)
      .list("", { limit: FOLDER_PAGE_SIZE, offset: folderOffset });
    if (fErr) throw fErr;
    if (!entries.length) break;
    for (const folder of entries) {
      if (!folder.name) continue;
      const prefix = folder.name;
      let offset = 0;
      for (;;) {
        const { data: files, error } = await db.storage
          .from(bucketId)
          .list(prefix, { limit: FILE_PAGE_SIZE, offset });
        if (error) throw error;
        if (!files.length) break;
        for (const f of files) {
          const name = `${prefix}/${f.name}`;
          const created = f.created_at ? Date.parse(f.created_at) : 0;
          if (isCandidate(f.name) && created < CUTOFF) candidates.push(name);
        }
        if (files.length < FILE_PAGE_SIZE) break;
        offset += FILE_PAGE_SIZE;
      }
    }
    if (entries.length < FOLDER_PAGE_SIZE) break;
    folderOffset += FOLDER_PAGE_SIZE;
  }
  return candidates;
}

// An edit waiting for review (C14) names its new files only here until it is
// approved. Listed FIRST in each bucket: an approval during the run moves the
// URLs into the live row, which is read after this.
const PENDING_EDITS = {
  table: "content_change_requests",
  column: "proposed_values",
  status: "pending",
};
// What the reviewer's "before" view shows while that edit waits.
const PENDING_BEFORE = {
  table: "content_change_requests",
  column: "before_snapshot",
  status: "pending",
};

const BUCKETS = [
  {
    id: "property-photos",
    // `-wm.` marks a watermarked listing photo — the only thing this app's
    // upload path ever writes here — so anything else in the bucket is left
    // untouched even if it somehow lacks a DB reference.
    isCandidate: (name) => name.includes("-wm."),
    refs: [
      PENDING_EDITS,
      PENDING_BEFORE,
      { table: "properties", column: "photos" },
      { table: "properties", column: "hotel_rooms" },
      { table: "properties", column: "construction_image_url" },
      { table: "project_updates", column: "photos" },
      { table: "project_updates", column: "video_url" },
      { table: "services", column: "photos" },
      { table: "services", column: "menu" },
      { table: "services", column: "menu_url" },
      { table: "service_menu_items", column: "photo_url" },
      // The rest of delete_listing's remaining-reference list (C64): no
      // listing photo is expected there, but one named there must stay.
      { table: "organizations", column: "logo_url" },
      { table: "organizations", column: "cover_url" },
      { table: "ads", column: "banner_url" },
      { table: "landing_banners", column: "image_url" },
      { table: "landing_banners", column: "video_url" },
      { table: "landing_banners", column: "video_poster_url" },
      { table: "blog_posts", column: "image_url" },
      { table: "blog_posts", column: "video_url" },
      { table: "blog_posts", column: "video_poster_url" },
      { table: "blog_posts", column: "content" },
      { table: "blog_posts", column: "content_en" },
      { table: "blog_posts", column: "content_ru" },
      // A handful of legacy avatars predate the dedicated `avatars` bucket
      // and still live here — keep excluding them from orphan consideration.
      { table: "profiles", column: "avatar_url" },
    ],
  },
  {
    id: "logos",
    isCandidate: () => true,
    refs: [
      PENDING_EDITS,
      PENDING_BEFORE,
      { table: "organizations", column: "logo_url" },
      { table: "organizations", column: "cover_url" },
    ],
  },
  {
    id: "avatars",
    isCandidate: () => true,
    refs: [PENDING_EDITS, PENDING_BEFORE, { table: "profiles", column: "avatar_url" }],
  },
  {
    id: "restaurant-menus",
    isCandidate: () => true,
    refs: [PENDING_EDITS, PENDING_BEFORE, { table: "services", column: "menu_url" }],
  },
];

let totalOrphans = 0;
for (const bucket of BUCKETS) {
  // Storage is listed BEFORE the references are read: a row written during the
  // run then names its file by the time the references are read.
  const candidates = await listCandidates(bucket.id, bucket.isCandidate);
  const referenced = await collectReferenced(bucket.id, bucket.refs);
  const orphans = candidates.filter((name) => !referenced.has(name));
  totalOrphans += orphans.length;

  console.log(
    `\n[${bucket.id}] Found ${orphans.length} orphaned object(s) (>1 day old, unreferenced).`,
  );
  orphans.forEach((n) => console.log("  " + n));

  if (COMMIT && orphans.length > 0) {
    for (let i = 0; i < orphans.length; i += 100) {
      const batch = orphans.slice(i, i + 100);
      const { error } = await db.storage.from(bucket.id).remove(batch);
      if (error) throw error;
      console.log(`[${bucket.id}] Deleted ${batch.length}.`);
    }
  }
}

if (!COMMIT) {
  console.log(
    `\nDry run. ${totalOrphans} orphan(s) total across ${BUCKETS.length} bucket(s). Re-run with --commit to delete.`,
  );
} else {
  console.log(`\nDone. ${totalOrphans} orphan(s) processed.`);
}
