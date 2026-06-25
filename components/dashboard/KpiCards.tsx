"use client";

import { motion } from "framer-motion";

import type { OverviewMetrics } from "@/lib/data/metrics";
import { cn } from "@/lib/utils/cn";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/lib/utils/format";

interface KpiCardsProps {
  metrics: OverviewMetrics;
  pulseKeys?: string[];
}

interface KpiCardConfig {
  key: string;
  label: string;
  value: string;
  sublabel?: string;
  delta?: number | null;
}

function getDelta(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / previous) * 100;
}

function buildCards(metrics: OverviewMetrics): KpiCardConfig[] {
  const { current, previous } = metrics;

  return [
    {
      key: "spend",
      label: "Total Spend",
      value: formatCurrency(current.spend),
      delta: getDelta(current.spend, previous.spend),
    },
    {
      key: "leads",
      label: "Total Leads",
      value: formatNumber(current.leads),
      delta: getDelta(current.leads, previous.leads),
    },
    {
      key: "appointments",
      label: "Appointments",
      value: formatNumber(current.appointments),
      delta: getDelta(current.appointments, previous.appointments),
    },
    {
      key: "cpl",
      label: "Cost per Lead",
      value: formatCurrency(current.costPerLead),
      sublabel: "CPL",
    },
    {
      key: "cpa",
      label: "Cost per Appointment",
      value: formatCurrency(current.costPerAppointment),
      sublabel: "CPA",
    },
    {
      key: "conversion",
      label: "Lead → Appt Rate",
      value: formatPercent(current.leadToAppointmentRate),
      sublabel: "Conversion",
    },
    {
      key: "avg-spend",
      label: "Avg Daily Spend",
      value: formatCurrency(current.avgDailySpend),
      sublabel: `${current.dayCount} days`,
    },
    {
      key: "avg-leads",
      label: "Avg Daily Leads",
      value: formatNumber(current.avgDailyLeads),
      sublabel: `${current.dayCount} days`,
    },
  ];
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

export function KpiCards({ metrics, pulseKeys = [] }: KpiCardsProps) {
  const cards = buildCards(metrics);
  const pulseSet = new Set(pulseKeys);

  return (
    <motion.div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {cards.map((card) => (
        <motion.div
          key={card.key}
          variants={cardVariants}
          className={cn(
            "rounded-lg border bg-card p-4 shadow-sm transition-shadow",
            pulseSet.has(card.key) && "ring-2 ring-primary/40",
          )}
        >
          <p className="text-sm text-muted-foreground">{card.label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">
            {card.value}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            {card.sublabel ? (
              <span className="text-muted-foreground">{card.sublabel}</span>
            ) : (
              <span />
            )}
            {card.delta != null ? (
              <span
                className={cn(
                  "font-medium",
                  card.delta > 0
                    ? "text-success"
                    : card.delta < 0
                      ? "text-destructive"
                      : "text-muted-foreground",
                )}
              >
                {card.delta > 0 ? "+" : ""}
                {card.delta.toFixed(1)}% vs prior
              </span>
            ) : null}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
