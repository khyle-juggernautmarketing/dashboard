"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ChartMetric, DailyChartPoint } from "@/lib/data/metrics";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";

interface OverviewChartProps {
  charts: Record<ChartMetric, DailyChartPoint[]>;
}

const TABS: { key: ChartMetric; label: string }[] = [
  { key: "spend", label: "Spend" },
  { key: "leads", label: "Leads" },
  { key: "appointments", label: "Appointments" },
];

function formatChartValue(metric: ChartMetric, value: number) {
  return metric === "spend" ? formatCurrency(value) : formatNumber(value);
}

export function OverviewChart({ charts }: OverviewChartProps) {
  const [metric, setMetric] = useState<ChartMetric>("spend");
  const data = useMemo(
    () =>
      charts[metric].map((point) => ({
        ...point,
        label: formatDate(point.date, "MMM d"),
      })),
    [charts, metric],
  );

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Daily Trend</h2>
        <div className="flex rounded-lg border bg-muted/40 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMetric(tab.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                metric === tab.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No data for the selected range.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="label"
                tick={{ fill: "currentColor", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "currentColor", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) =>
                  metric === "spend"
                    ? `$${Math.round(value).toLocaleString()}`
                    : value.toLocaleString()
                }
              />
              <Tooltip
                formatter={(value: number) => [
                  formatChartValue(metric, value),
                  TABS.find((tab) => tab.key === metric)?.label,
                ]}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.5rem",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
