"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { LeadAnalyticsDailyRow } from "@/lib/data/analytics";
import { formatDate, formatNumber } from "@/lib/utils/format";

interface LeadsPerDayChartProps {
  data: LeadAnalyticsDailyRow[];
  title?: string;
  emptyMessage?: string;
  valueLabel?: string;
}

export function LeadsPerDayChart({
  data,
  title = "Leads per Day",
  emptyMessage = "No leads for the selected range.",
  valueLabel = "Leads",
}: LeadsPerDayChartProps) {
  const chartData = useMemo(
    () =>
      data.map((row) => ({
        ...row,
        label: formatDate(row.date, "MMM d"),
      })),
    [data],
  );

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="h-72 w-full">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="label"
                tick={{ fill: "currentColor", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "currentColor", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                formatter={(value: number) => [formatNumber(value), valueLabel]}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.5rem",
                }}
              />
              <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
