"use client";

import { useMemo } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import type { LeadAnalyticsAccountRow } from "@/lib/data/analytics";
import { formatNumber } from "@/lib/utils/format";

interface LeadsByAccountChartProps {
  data: LeadAnalyticsAccountRow[];
  title?: string;
  emptyMessage?: string;
}

const CHART_COLORS = [
  "var(--primary)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

export function LeadsByAccountChart({
  data,
  title = "Leads by Account",
  emptyMessage = "No account breakdown for the selected range.",
}: LeadsByAccountChartProps) {
  const total = useMemo(
    () => data.reduce((sum, row) => sum + row.count, 0),
    [data],
  );

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="h-72 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="account"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={entry.account}
                    fill={CHART_COLORS[index % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, _name, item) => {
                  const share =
                    total > 0
                      ? `${((value / total) * 100).toFixed(1)}%`
                      : "0%";
                  return [
                    `${formatNumber(value)} (${share})`,
                    String(item.payload.account),
                  ];
                }}
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.5rem",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {data.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {data.map((row, index) => (
            <li
              key={row.account}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                  }}
                />
                <span className="truncate">{row.account}</span>
              </div>
              <span className="shrink-0 font-medium">{formatNumber(row.count)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
