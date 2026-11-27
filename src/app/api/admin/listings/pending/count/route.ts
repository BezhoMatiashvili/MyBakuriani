import { requireAdmin } from "@/lib/auth/require-admin";
import { createServiceClient } from "@/lib/supabase/admin";
import { loadPendingQueueCounts } from "./queues";

export const runtime = "nodejs";

// Lightweight pending-verifications count for the admin sidebar badge. The
// sibling /pending route returns full rows + owner joins — too heavy to poll
// on every admin navigation.
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const db = createServiceClient();

  let queues;
  let memberships: number;
  try {
    const [counts, membershipsRes] = await Promise.all([
      loadPendingQueueCounts(db),
      db
        .from("user_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending_approval"),
    ]);
    if (membershipsRes.error) throw new Error(membershipsRes.error.message);
    queues = counts;
    memberships = membershipsRes.count ?? 0;
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }

  return Response.json(
    {
      count:
        queues.properties +
        queues.services +
        queues.changes +
        queues.ownership,
      changes: queues.changes,
      memberships,
      ownership: queues.ownership,
    },
    // Short private cache: the badge refetches on every admin navigation,
    // so let rapid navigations reuse the response for 30s.
    { headers: { "Cache-Control": "private, max-age=30" } },
  );
}
