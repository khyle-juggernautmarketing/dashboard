"use client";

import { AlertTriangle, Loader2, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { AccountMetricsTable } from "@/components/ad-accounts/AccountMetricsTable";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { OverviewChart } from "@/components/dashboard/OverviewChart";
import type {
  ChartMetric,
  DailyChartPoint,
  OverviewMetrics,
  ReconciliationResult,
} from "@/lib/data/metrics";
import { useOverviewRealtime } from "@/lib/realtime/useOverviewRealtime";
import type { AccountMetrics } from "@/lib/types/database";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

interface OverviewPageClientProps {
  metrics: OverviewMetrics;
  charts: Record<ChartMetric, DailyChartPoint[]>;
  reconciliation: ReconciliationResult;
  rangeLabel: string;
  accountMetrics: AccountMetrics[];
}

function getPulseKeys(
  previous: OverviewMetrics,
  next: OverviewMetrics,
): string[] {
  const keys: string[] = [];
  const pairs: Array<[string, number, number]> = [
    ["spend", previous.current.spend, next.current.spend],
    ["leads", previous.current.leads, next.current.leads],
    ["appointments", previous.current.appointments, next.current.appointments],
    ["cpl", previous.current.costPerLead ?? 0, next.current.costPerLead ?? 0],
    ["cpa", previous.current.costPerAppointment ?? 0, next.current.costPerAppointment ?? 0],
    [
      "conversion",
      previous.current.leadToAppointmentRate ?? 0,
      next.current.leadToAppointmentRate ?? 0,
    ],
    ["avg-spend", previous.current.avgDailySpend, next.current.avgDailySpend],
    ["avg-leads", previous.current.avgDailyLeads, next.current.avgDailyLeads],
  ];

  for (const [key, before, after] of pairs) {
    if (before !== after) {
      keys.push(key);
    }
  }

  return keys;
}

export function OverviewPageClient({
  metrics: initialMetrics,
  charts: initialCharts,
  reconciliation: initialReconciliation,
  rangeLabel,
  accountMetrics,
}: OverviewPageClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [metrics, setMetrics] = useState(initialMetrics);
  const [charts, setCharts] = useState(initialCharts);
  const [reconciliation, setReconciliation] = useState(initialReconciliation);
  const [lastRefreshed, setLastRefreshed] = useState(() => new Date());
  const [pulseKeys, setPulseKeys] = useState<string[]>([]);

  useEffect(() => {
    setMetrics((previous) => {
      const next = initialMetrics;
      setPulseKeys(getPulseKeys(previous, next));
      return next;
    });
    setCharts(initialCharts);
    setReconciliation(initialReconciliation);
    setLastRefreshed(new Date());
  }, [initialCharts, initialMetrics, initialReconciliation]);

  useEffect(() => {
    if (pulseKeys.length === 0) {
      return;
    }

    const timeout = setTimeout(() => setPulseKeys([]), 1200);
    return () => clearTimeout(timeout);
  }, [pulseKeys]);

  const refresh = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  const { status: realtimeStatus } = useOverviewRealtime(refresh);

  const realtimeLabel = useMemo(() => {
    if (realtimeStatus === "connected") {
      return "Live";
    }

    if (realtimeStatus === "reconnecting") {
      return "Reconnecting…";
    }

    return "Offline";
  }, [realtimeStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">{rangeLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {reconciliation.isDivergent ? (
            <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Data sync warning: campaign leads ({reconciliation.campaignLeads}) vs
                actual leads ({reconciliation.actualLeads}) differ by{" "}
                {reconciliation.divergencePercent.toFixed(1)}%
              </span>
            </div>
          ) : null}

          <div
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
              realtimeStatus === "connected"
                ? "border-success/30 text-success"
                : "border-border text-muted-foreground",
            )}
          >
            {realtimeStatus === "connected" ? (
              <Wifi className="h-4 w-4" />
            ) : (
              <WifiOff className="h-4 w-4" />
            )}
            <span>{realtimeLabel}</span>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Refresh
          </button>

          <p className="text-xs text-muted-foreground">
            Last refreshed {formatDateTime(lastRefreshed)}
          </p>
        </div>
      </div>

      <KpiCards metrics={metrics} pulseKeys={pulseKeys} />
      <AccountMetricsTable accounts={accountMetrics} />
      <OverviewChart charts={charts} />
    </div>
  );
}
