import { differenceInCalendarDays } from "date-fns";

import {
  getPreviousPeriod,
  toDateString,
  type DateRange,
} from "@/lib/dates/ranges";
import { filterAllowedAdAccounts, isAllowedAdAccount } from "@/lib/data/active-account-filter";
import { createClient } from "@/lib/supabase/server";
import type { AccountMetrics } from "@/lib/types/database";

const RECONCILIATION_THRESHOLD = 0.05;

type CampaignRow = {
  account_name: string;
  campaign_date: string;
  amount_spent: number | null;
  leads_generated: number | null;
  total_appointments: number | null;
};

type EnabledAccount = {
  account_name: string;
  partner_aliases: string[];
};

export type ChartMetric = "spend" | "leads" | "appointments";

export interface OverviewTotals {
  spend: number;
  leads: number;
  appointments: number;
  costPerLead: number | null;
  costPerAppointment: number | null;
  leadToAppointmentRate: number | null;
  avgDailySpend: number;
  avgDailyLeads: number;
  dayCount: number;
}

export interface OverviewMetrics {
  current: OverviewTotals;
  previous: OverviewTotals;
}

export interface DailyChartPoint {
  date: string;
  value: number;
}

export interface ReconciliationResult {
  campaignLeads: number;
  actualLeads: number;
  divergencePercent: number;
  isDivergent: boolean;
}

async function getEnabledAccounts(): Promise<EnabledAccount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ad_accounts")
    .select("account_name, partner_aliases")
    .eq("is_enabled", true);

  if (error) {
    throw new Error(`Failed to load enabled accounts: ${error.message}`);
  }

  return filterAllowedAdAccounts(data ?? []);
}

function getPartnerMatchers(accounts: EnabledAccount[]): string[] {
  const matchers = new Set<string>();

  for (const account of accounts) {
    matchers.add(account.account_name);
    for (const alias of account.partner_aliases ?? []) {
      matchers.add(alias);
    }
  }

  return [...matchers];
}

async function fetchCampaignRows(
  start: Date,
  end: Date,
  accountNames: string[],
): Promise<CampaignRow[]> {
  if (accountNames.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("campaigns")
    .select(
      "account_name, campaign_date, amount_spent, leads_generated, total_appointments",
    )
    .gte("campaign_date", toDateString(start))
    .lte("campaign_date", toDateString(end))
    .in("account_name", accountNames);

  if (error) {
    throw new Error(`Failed to load campaigns: ${error.message}`);
  }

  return data ?? [];
}

function aggregateAccountMetrics(rows: CampaignRow[]): AccountMetrics[] {
  const byAccount = new Map<string, AccountMetrics>();

  for (const row of rows) {
    const existing = byAccount.get(row.account_name) ?? {
      account_name: row.account_name,
      spend: 0,
      leads: 0,
      appointments: 0,
      cost_per_lead: null,
      cost_per_appointment: null,
    };

    existing.spend += row.amount_spent ?? 0;
    existing.leads += row.leads_generated ?? 0;
    existing.appointments += row.total_appointments ?? 0;
    byAccount.set(row.account_name, existing);
  }

  return [...byAccount.values()]
    .filter((account) => isAllowedAdAccount(account.account_name))
    .map((account) => ({
    ...account,
    cost_per_lead:
      account.leads > 0
        ? Math.round((account.spend / account.leads) * 100) / 100
        : null,
    cost_per_appointment:
      account.appointments > 0
        ? Math.round((account.spend / account.appointments) * 100) / 100
        : null,
  }));
}

function aggregateOverviewTotals(
  rows: CampaignRow[],
  start: Date,
  end: Date,
): OverviewTotals {
  const spend = rows.reduce((sum, row) => sum + (row.amount_spent ?? 0), 0);
  const leads = rows.reduce(
    (sum, row) => sum + (row.leads_generated ?? 0),
    0,
  );
  const appointments = rows.reduce(
    (sum, row) => sum + (row.total_appointments ?? 0),
    0,
  );
  const dayCount = Math.max(1, differenceInCalendarDays(end, start) + 1);

  return {
    spend,
    leads,
    appointments,
    costPerLead:
      leads > 0 ? Math.round((spend / leads) * 100) / 100 : null,
    costPerAppointment:
      appointments > 0
        ? Math.round((spend / appointments) * 100) / 100
        : null,
    leadToAppointmentRate:
      leads > 0
        ? Math.round((appointments / leads) * 1000) / 10
        : null,
    avgDailySpend: Math.round((spend / dayCount) * 100) / 100,
    avgDailyLeads: Math.round((leads / dayCount) * 100) / 100,
    dayCount,
  };
}

export async function fetchAccountMetrics(
  start: Date,
  end: Date,
): Promise<AccountMetrics[]> {
  const enabledAccounts = await getEnabledAccounts();
  const accountNames = enabledAccounts.map((account) => account.account_name);
  const rows = await fetchCampaignRows(start, end, accountNames);

  return aggregateAccountMetrics(rows);
}

export async function fetchOverviewMetrics(
  start: Date,
  end: Date,
): Promise<OverviewMetrics> {
  const enabledAccounts = await getEnabledAccounts();
  const accountNames = enabledAccounts.map((account) => account.account_name);

  const currentRows = await fetchCampaignRows(start, end, accountNames);
  const previousRange = getPreviousPeriod({
    preset: "custom",
    start,
    end,
    label: "",
  });
  const previousRows = await fetchCampaignRows(
    previousRange.start,
    previousRange.end,
    accountNames,
  );

  return {
    current: aggregateOverviewTotals(currentRows, start, end),
    previous: aggregateOverviewTotals(
      previousRows,
      previousRange.start,
      previousRange.end,
    ),
  };
}

export async function fetchDailyChart(
  start: Date,
  end: Date,
  metric: ChartMetric,
): Promise<DailyChartPoint[]> {
  const enabledAccounts = await getEnabledAccounts();
  const accountNames = enabledAccounts.map((account) => account.account_name);
  const rows = await fetchCampaignRows(start, end, accountNames);
  const byDate = new Map<string, number>();

  for (const row of rows) {
    const current = byDate.get(row.campaign_date) ?? 0;
    const value =
      metric === "spend"
        ? (row.amount_spent ?? 0)
        : metric === "leads"
          ? (row.leads_generated ?? 0)
          : (row.total_appointments ?? 0);

    byDate.set(row.campaign_date, current + value);
  }

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({
      date,
      value: Math.round(value * 100) / 100,
    }));
}

export async function checkReconciliation(
  start: Date,
  end: Date,
): Promise<ReconciliationResult> {
  const enabledAccounts = await getEnabledAccounts();
  const accountNames = enabledAccounts.map((account) => account.account_name);
  const partnerMatchers = getPartnerMatchers(enabledAccounts);
  const rows = await fetchCampaignRows(start, end, accountNames);
  const campaignLeads = rows.reduce(
    (sum, row) => sum + (row.leads_generated ?? 0),
    0,
  );

  if (partnerMatchers.length === 0) {
    return {
      campaignLeads,
      actualLeads: 0,
      divergencePercent: 0,
      isDivergent: false,
    };
  }

  const supabase = await createClient();
  const { count, error } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true })
    .gte("created_at", start.toISOString())
    .lte("created_at", end.toISOString())
    .in("partner_name", partnerMatchers);

  if (error) {
    throw new Error(`Failed to reconcile leads: ${error.message}`);
  }

  const actualLeads = count ?? 0;
  const baseline = Math.max(campaignLeads, actualLeads, 1);
  const divergencePercent =
    Math.round((Math.abs(campaignLeads - actualLeads) / baseline) * 1000) / 10;

  return {
    campaignLeads,
    actualLeads,
    divergencePercent,
    isDivergent: divergencePercent > RECONCILIATION_THRESHOLD * 100,
  };
}

export async function fetchOverviewData(range: DateRange) {
  const [metrics, spendChart, leadsChart, appointmentsChart, reconciliation] =
    await Promise.all([
      fetchOverviewMetrics(range.start, range.end),
      fetchDailyChart(range.start, range.end, "spend"),
      fetchDailyChart(range.start, range.end, "leads"),
      fetchDailyChart(range.start, range.end, "appointments"),
      checkReconciliation(range.start, range.end),
    ]);

  return {
    metrics,
    charts: {
      spend: spendChart,
      leads: leadsChart,
      appointments: appointmentsChart,
    },
    reconciliation,
  };
}
