import { requireAdmin } from "@/lib/auth/require-admin";
import { createServiceClient } from "@/lib/supabase/admin";
import { fetchAllRows } from "@/lib/data/fetchAllRows";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

// Client-detail page data: profile + owned properties and services + this
// seller's own manual bookings (public.bookings has no writers anywhere in the
// repo — see docs/contracts.md C25 / the no-online-booking-flow memory note).
// Every row: the page counts them.
export async function GET(_req: Request, ctx: RouteContext) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await ctx.params;
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const db = createServiceClient();
  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (profileError) {
    return Response.json({ error: profileError.message }, { status: 500 });
  }
  if (!profile) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const [properties, services, bookings] = await Promise.all([
      fetchAllRows((from, to) =>
        db
          .from("properties")
          .select("*")
          .eq("owner_id", id)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        db
          .from("services")
          .select("*")
          .eq("owner_id", id)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        db
          .from("manual_bookings")
          .select("*")
          .eq("owner_id", id)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
    ]);
    return Response.json({ profile, properties, services, bookings });
  } catch (err) {
    return Response.json(
      { error: (err as { message?: string }).message ?? "error" },
      { status: 500 },
    );
  }
}
