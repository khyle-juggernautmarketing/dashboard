import { OverviewPageClient } from "@/components/dashboard/OverviewPageClient";
import { getDateRange, DEFAULT_DATE_PRESET } from "@/lib/dates/ranges";
import { fetchAccountMetrics, fetchOverviewData } from "@/lib/data/metrics";
import { sortAccountsByCpa } from "@/lib/metrics/cpa-tier";

export default async function DashboardPage() {
  const range = getDateRange(DEFAULT_DATE_PRESET);
  const [{ metrics, charts, reconciliation }, accountMetrics] = await Promise.all([
    fetchOverviewData(range),
    fetchAccountMetrics(range.start, range.end),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <OverviewPageClient
        metrics={metrics}
        charts={charts}
        reconciliation={reconciliation}
        rangeLabel={range.label}
        accountMetrics={sortAccountsByCpa(accountMetrics)}
      />
    </main>
  );
}
