// The four admin review queues (C26), counted with the service role for the
// sidebar badge (route.ts) and the home page's "over 24 hours" banner.
// Type-only imports: scripts/unit loads this file with Node's type stripping.
import type { createServiceClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createServiceClient>;

export type PendingQueueCounts = {
  properties: number;
  services: number;
  changes: number;
  ownership: number;
};

const HEAD = { count: "exact", head: true } as const;

/**
 * Pending items in the four review queues, or only those created before
 * `createdBefore` (overdueCutoff()). Throws on a read error: a failed count is
 * never 0.
 */
export async function loadPendingQueueCounts(
  db: Db,
  createdBefore?: string,
): Promise<PendingQueueCounts> {
  let properties = db
    .from("properties")
    .select("id", HEAD)
    .eq("status", "pending");
  let services = db.from("services").select("id", HEAD).eq("status", "pending");
  let changes = db
    .from("content_change_requests")
    .select("id", HEAD)
    .eq("status", "pending");
  let ownership = db
    .from("ownership_verifications")
    .select("id", HEAD)
    .eq("status", "pending");
  if (createdBefore) {
    properties = properties.lt("created_at", createdBefore);
    services = services.lt("created_at", createdBefore);
    changes = changes.lt("created_at", createdBefore);
    ownership = ownership.lt("created_at", createdBefore);
  }

  const results = await Promise.all([properties, services, changes, ownership]);
  const [p, s, c, o] = results.map((result) => {
    if (result.error) throw new Error(result.error.message);
    return result.count ?? 0;
  });
  return { properties: p, services: s, changes: c, ownership: o };
}
