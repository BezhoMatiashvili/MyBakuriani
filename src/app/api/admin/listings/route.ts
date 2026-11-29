import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServiceClient } from "@/lib/supabase/admin";
import { listingTag } from "@/lib/data/getCachedPublicListing";
import { revalidateListingLists } from "@/lib/data/revalidateListings";
import { fetchAllRows } from "@/lib/data/fetchAllRows";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const db = createServiceClient();

  // Every property AND service, newest first: the screen searches and filters
  // only what it receives, so a cap would make older listings impossible to
  // find (C63). The owner's phone is searched there.
  const allProperties = () =>
    fetchAllRows((from, to) =>
      db
        .from("properties")
        .select(
          "*, owner:profiles!properties_owner_id_fkey(display_name, phone)",
        )
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );

  const allServices = () =>
    fetchAllRows((from, to) =>
      db
        .from("services")
        .select("*, owner:profiles!services_owner_id_fkey(display_name, phone)")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );

  try {
    const [properties, services] = await Promise.all([
      allProperties(),
      allServices(),
    ]);
    const rows = [
      ...properties.map((row) => ({ ...row, kind: "property" })),
      ...services.map((row) => ({ ...row, kind: "service" })),
    ].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
    return Response.json({ rows, total: rows.length });
  } catch (err) {
    const message = (err as { message?: string }).message ?? "error";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as {
    id?: string;
    kind?: "property" | "service";
    status?: "active" | "blocked" | "pending" | "draft";
    is_new?: boolean;
  } | null;
  if (!body?.id || !body.kind) {
    return Response.json({ error: "id and kind required" }, { status: 400 });
  }
  if (body.status === undefined && body.is_new === undefined) {
    return Response.json(
      { error: "status or is_new required" },
      { status: 400 },
    );
  }
  if (body.is_new !== undefined && body.kind !== "service") {
    return Response.json(
      { error: "is_new only applies to services" },
      { status: 400 },
    );
  }
  const db = createServiceClient(guard.admin.userId);
  const table = body.kind === "property" ? "properties" : "services";
  const patch: Record<string, unknown> = {};
  if (body.status !== undefined) patch.status = body.status;
  if (body.is_new !== undefined) patch.is_new = body.is_new;
  const { error } = await db.from(table).update(patch).eq("id", body.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  // Status / is_new change affects the cached public listing + list pages.
  revalidateTag(listingTag(body.kind, body.id));
  revalidateListingLists(body.kind);
  return Response.json({ ok: true });
}
