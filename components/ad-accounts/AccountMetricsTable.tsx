"use client";

import { useMemo, useState } from "react";

import {
  CPA_TIER_STYLES,
  getCpaTier,
  sortAccountsByCpa,
} from "@/lib/metrics/cpa-tier";
import type { AccountMetrics } from "@/lib/types/database";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

interface AccountMetricsTableProps {
  accounts: AccountMetrics[];
  title?: string;
}

export function AccountMetricsTable({
  accounts,
  title = "Ad Accounts",
}: AccountMetricsTableProps) {
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = normalizedQuery
      ? accounts.filter((account) =>
          account.account_name.toLowerCase().includes(normalizedQuery),
        )
      : accounts;

    return sortAccountsByCpa(filtered);
  }, [accounts, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="flex items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search accounts…"
            className="w-full max-w-xs rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2"
          />
          <p className="text-sm text-muted-foreground">
            {rows.length} account{rows.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="min-w-full text-sm">
          <thead className="bg-muted text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Ad Spend</th>
              <th className="px-4 py-3 font-medium">Leads</th>
              <th className="px-4 py-3 font-medium">Appointments</th>
              <th className="px-4 py-3 font-medium">Cost per Lead</th>
              <th className="px-4 py-3 font-medium">Cost per Appointment</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No accounts match your search.
                </td>
              </tr>
            ) : (
              rows.map((account) => {
                const tier = getCpaTier(
                  account.appointments,
                  account.cost_per_appointment,
                );
                const styles = CPA_TIER_STYLES[tier];

                return (
                  <tr
                    key={account.account_name}
                    className={cn("border-t", styles.bg, styles.border)}
                  >
                    <td className={cn("px-4 py-3 font-medium", styles.text)}>
                      {account.account_name}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(account.spend)}
                    </td>
                    <td className="px-4 py-3">
                      {formatNumber(account.leads)}
                    </td>
                    <td className="px-4 py-3">
                      {formatNumber(account.appointments)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(account.cost_per_lead)}
                    </td>
                    <td className={cn("px-4 py-3 font-semibold", styles.text)}>
                      {formatCurrency(account.cost_per_appointment)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm border-l-4 border-l-emerald-600 bg-emerald-50" />
          CPA ≤ $100
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm border-l-4 border-l-amber-600 bg-amber-50" />
          CPA $101–$299
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm border-l-4 border-l-red-600 bg-red-50" />
          No appointments or CPA &gt; $300
        </span>
      </div>
    </div>
  );
}
