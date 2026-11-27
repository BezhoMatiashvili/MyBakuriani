import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServiceClient } from "@/lib/supabase/admin";
import { listingTag } from "@/lib/data/getCachedPublicListing";
import { revalidateListingLists } from "@/lib/data/revalidateListings";
import { fetchAllRows } from "@/lib/data/fetchAllRows";
import type { Database } from "@/lib/types/database";

export const runtime = "nodejs";

type ServiceCategory = Database["public"]["Enums"]["service_category"];

// Per-filter service categories; "all" and "property" are handled separately.
const SERVICE_CATEGORY_MAP: Record<string, ServiceCategory[]> = {
  transport: ["transport"],
  services: ["cleaning", "handyman"],
  food: ["food"],
  entertainment: ["entertainment"],
  employment: ["employment"],
};

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const { searchParams } = req.nextUrl;
  const category = searchParams.get("category") ?? "all";
  const db = createServiceClient();

  // Every listing, newest first: the screen searches only what it receives, so
  // a cap would make older listings impossible to find (C63).
  const allProperties = () =>
    fetchAllRows((from, to) =>
      db
        .from("properties")
        .select("*, owner:profiles!properties_owner_id_fkey(display_name)")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );

  const allServices = (categories?: ServiceCategory[]) =>
    fetchAllRows((from, to) => {
      let q = db
        .from("services")
        .select("*, owner:profiles!services_owner_id_fkey(display_name)");
      if (categories) q = q.in("category", categories);
      return q
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to);
    });

  const respond = <T>(rows: T[]) => Response.json({ rows, total: rows.length });

  try {
    if (category === "property") {
      const data = await allProperties();
      return respond(data.map((row) => ({ ...row, kind: "property" })));
    }

    if (category in SERVICE_CATEGORY_MAP) {
      const data = await allServices(SERVICE_CATEGORY_MAP[category]);
      return respond(data.map((row) => ({ ...row, kind: "service" })));
    }

    // "all": every property AND service across the whole platform, merged.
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
    return respond(rows);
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
