"use client";

import { Loader2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { toggleAccountAction } from "@/lib/actions/accounts";
import {
  CPA_TIER_STYLES,
  getCpaTier,
  sortAccountsByCpa,
} from "@/lib/metrics/cpa-tier";
import type { AdAccountWithMetrics } from "@/lib/data/accounts";
import { cn } from "@/lib/utils/cn";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "@/lib/utils/format";

interface AccountTableProps {
  accounts: AdAccountWithMetrics[];
}

export function AccountTable({ accounts }: AccountTableProps) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(accounts);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const visible = normalizedQuery
      ? rows.filter((account) => {
          const aliases = account.partner_aliases.join(" ").toLowerCase();
          return (
            account.account_name.toLowerCase().includes(normalizedQuery) ||
            aliases.includes(normalizedQuery)
          );
        })
      : rows;

    const metricsRows = visible.map((account) => ({
      account_name: account.account_name,
      spend: account.metrics?.spend ?? 0,
      leads: account.metrics?.leads ?? 0,
      appointments: account.metrics?.appointments ?? 0,
      cost_per_lead: account.metrics?.cost_per_lead ?? null,
      cost_per_appointment: account.metrics?.cost_per_appointment ?? null,
    }));

    const sortedMetrics = sortAccountsByCpa(metricsRows);
    const order = new Map(
      sortedMetrics.map((metric, index) => [metric.account_name, index]),
    );

    return [...visible].sort(
      (a, b) =>
        (order.get(a.account_name) ?? 0) - (order.get(b.account_name) ?? 0),
    );
  }, [query, rows]);

  function handleToggle(account: AdAccountWithMetrics) {
    setPendingId(account.id);
    startTransition(async () => {
      try {
        const updated = await toggleAccountAction(
          account.id,
          !account.is_enabled,
        );
        setRows((current) =>
          current.map((row) =>
            row.id === updated.id ? { ...row, ...updated } : row,
          ),
        );
      } finally {
        setPendingId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search accounts or aliases…"
          className="w-full max-w-md rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring focus:ring-2"
        />
        <p className="text-sm text-muted-foreground">
          {filteredRows.length} account{filteredRows.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Spend</th>
              <th className="px-4 py-3 font-medium">Leads</th>
              <th className="px-4 py-3 font-medium">Appointments</th>
              <th className="px-4 py-3 font-medium">CPL</th>
              <th className="px-4 py-3 font-medium">CPA</th>
              <th className="px-4 py-3 font-medium">Enabled</th>
              <th className="px-4 py-3 font-medium">Last Synced</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No accounts match your search.
                </td>
              </tr>
            ) : (
              filteredRows.map((account) => {
                const metrics = account.metrics;
                const tier = getCpaTier(
                  metrics?.appointments ?? 0,
                  metrics?.cost_per_appointment,
                );
                const styles = CPA_TIER_STYLES[tier];
                const isRowPending = isPending && pendingId === account.id;

                return (
                  <tr
                    key={account.id}
                    className={cn(
                      "border-t",
                      styles.bg,
                      styles.border,
                      !account.is_enabled && "opacity-60",
                    )}
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className={cn("font-medium", styles.text)}>
                          {account.account_name}
                        </p>
                        {account.partner_aliases.length > 0 ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {account.partner_aliases.join(", ")}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(metrics?.spend)}
                    </td>
                    <td className="px-4 py-3">
                      {formatNumber(metrics?.leads)}
                    </td>
                    <td className="px-4 py-3">
                      {formatNumber(metrics?.appointments)}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(metrics?.cost_per_lead)}
                    </td>
                    <td className={cn("px-4 py-3 font-medium", styles.text)}>
                      {formatCurrency(metrics?.cost_per_appointment)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(account)}
                        disabled={isRowPending}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                          account.is_enabled
                            ? "border-success/40 bg-success/10 text-success"
                            : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {isRowPending ? (
                          <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                        ) : account.is_enabled ? (
                          "Enabled"
                        ) : (
                          "Disabled"
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(account.last_synced_at)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
