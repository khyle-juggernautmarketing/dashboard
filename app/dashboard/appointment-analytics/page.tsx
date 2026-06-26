import { AppointmentAnalyticsPage } from "@/components/analytics/AppointmentAnalyticsPage";
import { fetchAppointmentAnalytics } from "@/lib/data/analytics";
import { resolveDateRangeFromSearchParams } from "@/lib/dates/ranges";

interface AppointmentAnalyticsRouteProps {
  searchParams: Promise<{
    preset?: string;
    start?: string;
    end?: string;
  }>;
}

export default async function AppointmentAnalyticsRoute({
  searchParams,
}: AppointmentAnalyticsRouteProps) {
  const params = await searchParams;
  const range = resolveDateRangeFromSearchParams(params);
  const analytics = await fetchAppointmentAnalytics(range.start, range.end);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AppointmentAnalyticsPage analytics={analytics} range={range} />
    </main>
  );
}
