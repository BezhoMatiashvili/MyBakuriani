import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { loadPendingQueueCounts } from "@/app/api/admin/listings/pending/count/queues";
import { overdueCutoff } from "@/lib/admin/backlog";
import { isAdminViewer } from "@/lib/auth/is-admin-viewer";
import { createServiceClient } from "@/lib/supabase/admin";
import { countryNames } from "@/lib/analytics/cities";
import AnalyticsDashboard from "@/components/admin/analytics/AnalyticsDashboard";
import AdminDashboardClient from "./AdminDashboardClient";

export default async function AdminDashboardPage() {
  // Layouts and pages render in parallel, so the layout's redirect does not
  // keep this page's output out of the response: check the role here, before
  // the service-role read.
  if (!(await isAdminViewer())) return null;
  const [pendingOver24, locale] = await Promise.all([
    overdueCount(),
    getLocale(),
  ]);

  return (
    <AdminDashboardClient pendingOver24={pendingOver24}>
      {/* useSearchParams: the period and filters live in the URL (C49). */}
      <Suspense fallback={null}>
        <AnalyticsDashboard countryNames={countryNames(locale)} />
      </Suspense>
    </AdminDashboardClient>
  );
}

// Review items waiting over 24 hours in all four queues (the sidebar badge's
// queues); null when they could not be counted.
async function overdueCount(): Promise<number | null> {
  try {
    const q = await loadPendingQueueCounts(
      createServiceClient(),
      overdueCutoff(Date.now()),
    );
    return q.properties + q.services + q.changes + q.ownership;
  } catch (err) {
    console.error("[admin-home] could not count the review backlog", err);
    return null;
  }
}
