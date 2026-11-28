import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { listingTag } from "@/lib/data/getCachedPublicListing";
import { revalidateListingLists } from "@/lib/data/revalidateListings";
import {
  isListingKind,
  isOwnListingFile,
  isPlainFileUrl,
  type DeleteImpact,
  type DeleteListingResult,
} from "@/lib/listings/delete";
import { createServiceClient } from "@/lib/supabase/admin";
import { parseStorageObjectUrl } from "@/lib/utils/photos";
import { isUuid } from "@/lib/utils/uuid";

export const runtime = "nodejs";

// Permanent listing delete (C64), admins only: owners cannot delete a listing.
// delete_listing() is service_role only, so this route is the only way to it.
// GET: what would be lost. DELETE: delete.

type Context = { params: Promise<{ kind: string; id: string }> };

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(_request: Request, context: Context) {
  return handle(context, true);
}

export async function DELETE(_request: Request, context: Context) {
  return handle(context, false);
}

async function handle({ params }: Context, dryRun: boolean) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { kind, id: rawId } = await params;
  const id = rawId.toLowerCase();
  if (!isListingKind(kind) || !isUuid(id))
    return json({ error: "not_found" }, 404);

  const db = createServiceClient(guard.admin.userId);
  const { data, error } = await db.rpc("delete_listing", {
    p_actor_id: guard.admin.userId,
    p_kind: kind,
    p_id: id,
    p_dry_run: dryRun,
  });
  if (error) {
    if (error.code === "42501") return json({ error: "forbidden" }, 403);
    if (error.code === "P0002") return json({ error: "not_found" }, 404);
    console.error("[listing-delete] failed", error.code, error.message);
    return json({ error: "server_error" }, 500);
  }

  if (dryRun)
    return json({ impact: (data as unknown as { impact: DeleteImpact }).impact });

  const result = data as unknown as DeleteListingResult;
  revalidateTag(listingTag(kind, id));
  revalidateListingLists(kind);
  await removeFiles(db, id, result);
  return json({ deleted: result.deleted });
}

// Best effort: the row is already gone, so a Storage failure is only logged.
async function removeFiles(
  db: ReturnType<typeof createServiceClient>,
  listingId: string,
  result: DeleteListingResult,
) {
  const byBucket = new Map<string, string[]>();
  for (const url of result.files) {
    const file = parseStorageObjectUrl(url);
    if (!file || !isOwnListingFile(file, result.ownerId)) continue;
    if (!isPlainFileUrl(url, file)) continue;
    byBucket.set(file.bucket, [...(byBucket.get(file.bucket) ?? []), file.path]);
  }
  // Job applications keep their CVs under the vacancy's own id.
  const cvs = result.cvPaths.filter((path) => path.startsWith(`${listingId}/`));
  if (cvs.length) byBucket.set("cv-documents", cvs);

  for (const [bucket, paths] of byBucket) {
    try {
      const { error } = await db.storage.from(bucket).remove(paths);
      if (error) throw error;
    } catch (err) {
      console.error("[listing-delete] files left behind", bucket, paths, err);
    }
  }
}
