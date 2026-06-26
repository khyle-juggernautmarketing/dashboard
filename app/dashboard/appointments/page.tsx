import { AppointmentsPageClient } from "@/components/appointments/AppointmentsPageClient";
import { getEnabledAccountFilters } from "@/lib/data/accounts";
import { fetchAppointments } from "@/lib/data/appointments";
import { getDateRange, DEFAULT_DATE_PRESET } from "@/lib/dates/ranges";

export default async function AppointmentsPage() {
  const range = getDateRange(DEFAULT_DATE_PRESET);
  const [appointments, accounts] = await Promise.all([
    fetchAppointments(range.start, range.end),
    getEnabledAccountFilters(),
  ]);

  return (
    <AppointmentsPageClient
      initialAppointments={appointments}
      accounts={accounts}
    />
  );
}
