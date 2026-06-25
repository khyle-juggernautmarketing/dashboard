import { AppointmentAnalyticsPage } from "@/components/analytics/AppointmentAnalyticsPage";
import { fetchAppointmentAnalytics } from "@/lib/data/analytics";
import { getDateRange, type DatePreset } from "@/lib/dates/ranges";

interface AppointmentAnalyticsRouteProps {
  searchParams: Promise<{
    preset?: string;
    start?: string;
    end?: string;
  }>;
}

function resolveRange(searchParams: {
  preset?: string;
  start?: string;
  end?: string;
}) {
  if (
    searchParams.preset === "custom" &&
    searchParams.start &&
    searchParams.end
  ) {
    return getDateRange("custom", {
      start: searchParams.start,
      end: searchParams.end,
    });
  }

  const preset = (searchParams.preset ?? "last_week") as DatePreset;
  const validPresets: DatePreset[] = [
    "yesterday",
    "last_week",
    "last_2_weeks",
    "last_3_weeks",
    "monthly",
    "custom",
  ];

  if (!validPresets.includes(preset) || preset === "custom") {
    return getDateRange("last_week");
  }

  return getDateRange(preset);
}

export default async function AppointmentAnalyticsRoute({
  searchParams,
}: AppointmentAnalyticsRouteProps) {
  const params = await searchParams;
  const range = resolveRange(params);
  const analytics = await fetchAppointmentAnalytics(range.start, range.end);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AppointmentAnalyticsPage analytics={analytics} range={range} />
    </main>
  );
}
