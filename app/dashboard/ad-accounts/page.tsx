import { AccountTable } from "@/components/ad-accounts/AccountTable";
import { SyncAccountsButton } from "@/components/ad-accounts/SyncAccountsButton";
import { getAdAccounts } from "@/lib/data/accounts";
import { getDateRange, DEFAULT_DATE_PRESET } from "@/lib/dates/ranges";
import { sortAccountsByCpa } from "@/lib/metrics/cpa-tier";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

export default async function AdAccountsPage() {
  const range = getDateRange(DEFAULT_DATE_PRESET);
  const accounts = await getAdAccounts(range.start, range.end);
  const metricsRows = accounts
    .filter((account) => account.is_enabled)
    .map((account) => ({
      account_name: account.account_name,
      spend: account.metrics?.spend ?? 0,
      leads: account.metrics?.leads ?? 0,
      appointments: account.metrics?.appointments ?? 0,
      cost_per_lead: account.metrics?.cost_per_lead ?? null,
      cost_per_appointment: account.metrics?.cost_per_appointment ?? null,
    }));

  const sortedMetrics = sortAccountsByCpa(metricsRows);
  const totalSpend = metricsRows.reduce((sum, row) => sum + row.spend, 0);
  const totalLeads = metricsRows.reduce((sum, row) => sum + row.leads, 0);
  const totalAppointments = metricsRows.reduce(
    (sum, row) => sum + row.appointments,
    0,
  );
  const greenCount = sortedMetrics.filter(
    (row) => row.appointments > 0 && (row.cost_per_appointment ?? 999) <= 100,
  ).length;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ad Accounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">{range.label}</p>
        </div>
        <SyncAccountsButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Accounts" value={formatNumber(accounts.length)} />
        <SummaryCard
          label="Enabled Accounts"
          value={formatNumber(accounts.filter((account) => account.is_enabled).length)}
        />
        <SummaryCard label="Total Spend" value={formatCurrency(totalSpend)} />
        <SummaryCard
          label="Green CPA Accounts"
          value={formatNumber(greenCount)}
          hint={`${formatNumber(totalLeads)} leads · ${formatNumber(totalAppointments)} appts`}
        />
      </div>

      <AccountTable accounts={accounts} />
    </main>
  );
}

function SummaryCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
