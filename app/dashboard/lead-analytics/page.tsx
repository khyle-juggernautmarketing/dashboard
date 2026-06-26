import { LeadAnalyticsPage } from "@/components/analytics/LeadAnalyticsPage";
import { fetchLeadAnalytics } from "@/lib/data/analytics";
import { resolveDateRangeFromSearchParams } from "@/lib/dates/ranges";

interface LeadAnalyticsRouteProps {
  searchParams: Promise<{
    preset?: string;
    start?: string;
    end?: string;
  }>;
}

export default async function LeadAnalyticsRoute({
  searchParams,
}: LeadAnalyticsRouteProps) {
  const params = await searchParams;
  const range = resolveDateRangeFromSearchParams(params);
  const analytics = await fetchLeadAnalytics(range.start, range.end);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <LeadAnalyticsPage analytics={analytics} range={range} />
    </main>
  );
}
