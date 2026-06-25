import type { AccountMetrics } from "@/lib/types/database";

export type CpaTier = "green" | "amber" | "red";

const TIER_ORDER: Record<CpaTier, number> = {
  green: 0,
  amber: 1,
  red: 2,
};

/**
 * CPA color tiers per plan:
 * - Green: appointments >= 1 AND CPA <= 100
 * - Amber: appointments >= 1 AND 101 <= CPA <= 299
 * - Red: appointments = 0 OR CPA > 300 OR CPA IS NULL
 */
export function getCpaTier(
  appointments: number,
  cpa: number | null | undefined,
): CpaTier {
  if (appointments <= 0) {
    return "red";
  }

  if (cpa == null) {
    return "red";
  }

  if (cpa <= 100) {
    return "green";
  }

  if (cpa <= 299) {
    return "amber";
  }

  return "red";
}

export function sortAccountsByCpa(
  accounts: AccountMetrics[],
): AccountMetrics[] {
  return [...accounts].sort((a, b) => {
    const tierA = getCpaTier(a.appointments, a.cost_per_appointment);
    const tierB = getCpaTier(b.appointments, b.cost_per_appointment);

    const tierDiff = TIER_ORDER[tierA] - TIER_ORDER[tierB];
    if (tierDiff !== 0) {
      return tierDiff;
    }

    const cpaA = a.cost_per_appointment ?? Number.POSITIVE_INFINITY;
    const cpaB = b.cost_per_appointment ?? Number.POSITIVE_INFINITY;

    return cpaA - cpaB;
  });
}

export const CPA_TIER_STYLES: Record<
  CpaTier,
  { bg: string; border: string; text: string }
> = {
  green: {
    bg: "bg-emerald-50",
    border: "border-l-4 border-l-emerald-600",
    text: "text-emerald-900",
  },
  amber: {
    bg: "bg-amber-50",
    border: "border-l-4 border-l-amber-600",
    text: "text-amber-900",
  },
  red: {
    bg: "bg-red-50",
    border: "border-l-4 border-l-red-600",
    text: "text-red-900",
  },
};
