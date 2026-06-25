import { LeadsPageClient } from "@/components/leads/LeadsPageClient";
import { getEnabledAccountFilters } from "@/lib/data/accounts";
import { fetchLeads } from "@/lib/data/leads";
import { getDateRange } from "@/lib/dates/ranges";

export default async function LeadsPage() {
  const range = getDateRange("last_week");
  const [leads, accounts] = await Promise.all([
    fetchLeads(range.start, range.end),
    getEnabledAccountFilters(),
  ]);

  return (
    <LeadsPageClient initialLeads={leads} accounts={accounts} />
  );
}
