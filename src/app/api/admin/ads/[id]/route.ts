import { NextRequest, after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { removeReplacedLandingMedia } from "@/lib/landing-media-cleanup";
import { createServiceClient } from "@/lib/supabase/admin";
import { safeHttpsUrl } from "@/lib/security";
import { isCreativeMediaUrl } from "@/lib/banner-creative";
import {
  isBannerPlacement,
  legacyPositionForPlacement,
} from "@/lib/banner-placements";
import { parseCampaignFields, SLOT_FULL_SQLSTATE } from "@/lib/ad-rotation";
import { ADVERTISER_MAX_LENGTH, parseAdvertiser } from "@/lib/analytics/model";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const AD_STATUSES = ["active", "paused", "expired"];

/**
 * Ads were create-and-delete-only, so fixing a typo meant deleting the row and
 * losing its impression history. Field-by-field partial update, mirroring the
 * shape of the banners PATCH route.
 *
 * revalidatePath IS required: the landing page renders its placements
 * server-side from fetchSlotCreatives under `revalidate = 120`, so the
 * home_hero ad is baked into ISR HTML. Without this, pausing or editing a
 * home-page ad would take up to two minutes to take effect — the first thing
 * anyone testing the new pause button would hit. (Other surfaces read the
 * client route and are bounded by its own 60s s-maxage.)
 */
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await ctx.params;
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const body = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body) return Response.json({ error: "invalid body" }, { status: 400 });

  const patch: Record<string, unknown> = {};

  if (typeof body.title === "string") {
    const title = body.title.trim();
    if (!title) {
      return Response.json({ error: "title required" }, { status: 400 });
    }
    patch.title = title;
  }

  if ("placement" in body) {
    if (!isBannerPlacement(body.placement)) {
      return Response.json({ error: "invalid placement" }, { status: 400 });
    }
    patch.placement = body.placement;
    patch.position = legacyPositionForPlacement(body.placement);
  }

  if ("url" in body) {
    const url = safeHttpsUrl(body.url);
    if (!url) {
      return Response.json(
        { error: "url must be a valid HTTPS URL" },
        { status: 400 },
      );
    }
    patch.url = url;
  }

  if ("banner_url" in body) {
    if (!isCreativeMediaUrl(body.banner_url)) {
      return Response.json(
        { error: "banner_url must be an uploaded image or video" },
        { status: 400 },
      );
    }
    patch.banner_url = safeHttpsUrl(body.banner_url);
  }

  if (typeof body.status === "string") {
    if (!AD_STATUSES.includes(body.status)) {
      return Response.json({ error: "invalid status" }, { status: 400 });
    }
    patch.status = body.status;
  }

  // C47: share of voice, priority and frequency cap — only the ones sent.
  const campaign = parseCampaignFields(body, { partial: true });
  if (!campaign.ok) {
    return Response.json({ error: campaign.error }, { status: 400 });
  }
  Object.assign(patch, campaign.fields);

  // C49: who the ad is sold to; null or "" clears it.
  if ("advertiser" in body) {
    const advertiser = parseAdvertiser(body.advertiser);
    if (advertiser === undefined) {
      return Response.json(
        {
          error: `advertiser must be at most ${ADVERTISER_MAX_LENGTH} characters`,
        },
        { status: 400 },
      );
    }
    patch.advertiser = advertiser;
  }

  if (typeof body.start_at === "string") patch.start_at = body.start_at;
  if (typeof body.end_at === "string") patch.end_at = body.end_at;

  const start = patch.start_at ?? null;
  const end = patch.end_at ?? null;
  if (
    typeof start === "string" &&
    typeof end === "string" &&
    new Date(end) < new Date(start)
  ) {
    return Response.json(
      { error: "end_at cannot precede start_at" },
      { status: 400 },
    );
  }

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: "nothing to update" }, { status: 400 });
  }

  const db = createServiceClient(guard.admin.userId);
  // The file this edit may replace, read before the write (one small read on
  // a media save); a failed read only skips the cleanup below (C5).
  const before =
    "banner_url" in patch
      ? (await db.from("ads").select("banner_url").eq("id", id).maybeSingle())
          .data
      : null;
  const { data, error } = await db
    .from("ads")
    .update(patch)
    .eq("id", id)
    .select()
    .single();

  if (error?.code === SLOT_FULL_SQLSTATE) {
    // ads_enforce_slot_capacity: a resume, a new share or new dates would
    // take the slot's booked SOV over 100 %.
    return Response.json(
      { error: "slot_full", remaining: Number(error.details) || 0 },
      { status: 409 },
    );
  }
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (before && before.banner_url !== data.banner_url) {
    // The deletion runs after the response.
    const replaced = before.banner_url;
    after(() => removeReplacedLandingMedia(db, "ads", [replaced]));
  }
  revalidatePath("/", "layout");
  return Response.json({ ad: data });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await ctx.params;
  if (!id) return Response.json({ error: "id required" }, { status: 400 });

  const db = createServiceClient(guard.admin.userId);
  const { error } = await db.from("ads").delete().eq("id", id);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
