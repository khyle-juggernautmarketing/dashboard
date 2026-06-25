"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarRange } from "lucide-react";

import { LeadsByAccountChart } from "@/components/analytics/LeadsByAccountChart";
import { LeadsPerDayChart } from "@/components/analytics/LeadsPerDayChart";
import { Input } from "@/components/ui/Input";
import type { AppointmentAnalytics } from "@/lib/data/analytics";
import {
  DATE_PRESET_OPTIONS,
  type DatePreset,
  type DateRange,
  toDateString,
} from "@/lib/dates/ranges";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatNumber, formatPercent } from "@/lib/utils/format";

interface AppointmentAnalyticsPageProps {
  analytics: AppointmentAnalytics;
  range: DateRange;
}

function getDelta(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / previous) * 100;
}

function KpiCard({
  label,
  value,
  sublabel,
  delta,
}: {
  label: string;
  value: string;
  sublabel?: string;
  delta?: number | null;
}) {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        {sublabel ? (
          <span className="text-muted-foreground">{sublabel}</span>
        ) : (
          <span />
        )}
        {delta != null ? (
          <span
            className={cn(
              "font-medium",
              delta > 0
                ? "text-success"
                : delta < 0
                  ? "text-destructive"
                  : "text-muted-foreground",
            )}
          >
            {delta > 0 ? "+" : ""}
            {delta.toFixed(1)}% vs prior
          </span>
        ) : null}
      </div>
    </div>
  );
}

function buildRangeUrl(preset: DatePreset, start: string, end: string): string {
  const params = new URLSearchParams();

  if (preset === "custom") {
    params.set("preset", "custom");
    params.set("start", start);
    params.set("end", end);
  } else {
    params.set("preset", preset);
  }

  return `/dashboard/appointment-analytics?${params.toString()}`;
}

export function AppointmentAnalyticsPage({
  analytics,
  range,
}: AppointmentAnalyticsPageProps) {
  const router = useRouter();
  const [preset, setPreset] = useState<DatePreset>(range.preset);
  const [customStart, setCustomStart] = useState(() => toDateString(range.start));
  const [customEnd, setCustomEnd] = useState(() => toDateString(range.end));

  function navigate(nextPreset: DatePreset, start?: string, end?: string) {
    const url =
      nextPreset === "custom" && start && end
        ? buildRangeUrl("custom", start, end)
        : buildRangeUrl(nextPreset, customStart, customEnd);

    router.push(url);
  }

  function handlePresetChange(nextPreset: DatePreset) {
    setPreset(nextPreset);

    if (nextPreset !== "custom") {
      navigate(nextPreset);
    }
  }

  function applyCustomRange() {
    if (!customStart || !customEnd) {
      return;
    }

    navigate("custom", customStart, customEnd);
  }

  const { current, previous, dailyBreakdown, byAccount } = analytics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Appointment Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{range.label}</p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {DATE_PRESET_OPTIONS.map((option) => {
              const isActive = preset === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handlePresetChange(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {preset === "custom" ? (
            <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-3">
              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                Start date
                <Input
                  type="date"
                  value={customStart}
                  onChange={(event) => setCustomStart(event.target.value)}
                  className="w-40"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                End date
                <Input
                  type="date"
                  value={customEnd}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="w-40"
                />
              </label>

              <button
                type="button"
                onClick={applyCustomRange}
                className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Apply
              </button>
            </div>
          ) : null}

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarRange className="h-3.5 w-3.5 text-primary" />
            <span>{range.label}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Appointments"
          value={formatNumber(current.totalAppointments)}
          delta={getDelta(
            current.totalAppointments,
            previous.totalAppointments,
          )}
        />
        <KpiCard
          label="Avg Daily Appointments"
          value={formatNumber(current.avgDailyAppointments)}
          sublabel={`${current.dayCount} days`}
          delta={getDelta(
            current.avgDailyAppointments,
            previous.avgDailyAppointments,
          )}
        />
        <KpiCard
          label="Active Accounts"
          value={formatNumber(current.activeAccounts)}
          delta={getDelta(current.activeAccounts, previous.activeAccounts)}
        />
        <KpiCard
          label="Top Account Share"
          value={
            byAccount[0]
              ? formatPercent(
                  current.totalAppointments > 0
                    ? (byAccount[0].count / current.totalAppointments) * 100
                    : 0,
                )
              : "—"
          }
          sublabel={byAccount[0]?.account ?? "No appointments"}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <LeadsPerDayChart
          data={dailyBreakdown}
          title="Appointments per Day"
          emptyMessage="No appointments for the selected range."
          valueLabel="Appointments"
        />
        <LeadsByAccountChart
          data={byAccount}
          title="Appointments by Account"
          emptyMessage="No appointment breakdown for the selected range."
        />
      </div>

      <div className="rounded-lg border bg-card shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-lg font-semibold">Daily Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Date
                </th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                  Appointments
                </th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                  Share
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dailyBreakdown.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No appointments for the selected range.
                  </td>
                </tr>
              ) : (
                dailyBreakdown.map((row) => (
                  <tr key={row.date} className="hover:bg-muted/20">
                    <td className="px-4 py-3">{formatDate(row.date)}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatNumber(row.count)}
                    </td>
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      {formatPercent(row.sharePercent)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
