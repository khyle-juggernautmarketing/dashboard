import { differenceInCalendarDays } from "date-fns";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

import { APP_TIMEZONE, getPreviousPeriod, toDateString } from "@/lib/dates/ranges";
import { filterAllowedAdAccounts } from "@/lib/data/active-account-filter";
import { createClient } from "@/lib/supabase/server";

type EnabledAccount = {
  account_name: string;
  partner_aliases: string[];
};

type LeadRow = {
  partner_name: string | null;
  created_at: string;
};

export interface LeadAnalyticsTotals {
  totalLeads: number;
  avgDailyLeads: number;
  activeAccounts: number;
  dayCount: number;
}

export interface LeadAnalyticsDailyRow {
  date: string;
  count: number;
  sharePercent: number;
}

export interface LeadAnalyticsAccountRow {
  account: string;
  count: number;
}

export interface LeadAnalytics {
  current: LeadAnalyticsTotals;
  previous: LeadAnalyticsTotals;
  dailyBreakdown: LeadAnalyticsDailyRow[];
  byAccount: LeadAnalyticsAccountRow[];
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

function buildPartnerToAccountMap(
  accounts: EnabledAccount[],
): Map<string, string> {
  const map = new Map<string, string>();

  for (const account of accounts) {
    map.set(account.account_name, account.account_name);
    for (const alias of account.partner_aliases ?? []) {
      map.set(alias, account.account_name);
    }
  }

  return map;
}

async function fetchLeadRows(
  start: Date,
  end: Date,
  partnerMatchers: string[],
): Promise<LeadRow[]> {
  if (partnerMatchers.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("partner_name, created_at")
    .gte("created_at", start.toISOString())
    .lte("created_at", end.toISOString())
    .in("partner_name", partnerMatchers);

  if (error) {
    throw new Error(`Failed to load leads: ${error.message}`);
  }

  return data ?? [];
}

function toLeadDateKey(createdAt: string): string {
  return format(toZonedTime(new Date(createdAt), APP_TIMEZONE), "yyyy-MM-dd");
}

function aggregateTotals(
  rows: LeadRow[],
  start: Date,
  end: Date,
  partnerToAccount: Map<string, string>,
): LeadAnalyticsTotals {
  const dayCount = Math.max(1, differenceInCalendarDays(end, start) + 1);
  const activeAccounts = new Set<string>();

  for (const row of rows) {
    if (!row.partner_name) {
      continue;
    }

    const account = partnerToAccount.get(row.partner_name);
    if (account) {
      activeAccounts.add(account);
    }
  }

  return {
    totalLeads: rows.length,
    avgDailyLeads: Math.round((rows.length / dayCount) * 100) / 100,
    activeAccounts: activeAccounts.size,
    dayCount,
  };
}

function aggregateDailyBreakdown(rows: LeadRow[]): LeadAnalyticsDailyRow[] {
  const byDate = new Map<string, number>();

  for (const row of rows) {
    const date = toLeadDateKey(row.created_at);
    byDate.set(date, (byDate.get(date) ?? 0) + 1);
  }

  const total = rows.length || 1;

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      count,
      sharePercent: Math.round((count / total) * 1000) / 10,
    }));
}

function aggregateByAccount(
  rows: LeadRow[],
  partnerToAccount: Map<string, string>,
): LeadAnalyticsAccountRow[] {
  const byAccount = new Map<string, number>();

  for (const row of rows) {
    if (!row.partner_name) {
      continue;
    }

    const account = partnerToAccount.get(row.partner_name) ?? "Unknown";
    byAccount.set(account, (byAccount.get(account) ?? 0) + 1);
  }

  return [...byAccount.entries()]
    .map(([account, count]) => ({ account, count }))
    .sort((a, b) => b.count - a.count);
}

export async function fetchLeadAnalytics(
  start: Date,
  end: Date,
): Promise<LeadAnalytics> {
  const enabledAccounts = await getEnabledAccounts();
  const partnerMatchers = getPartnerMatchers(enabledAccounts);
  const partnerToAccount = buildPartnerToAccountMap(enabledAccounts);

  const currentRows = await fetchLeadRows(start, end, partnerMatchers);
  const previousRange = getPreviousPeriod({
    preset: "custom",
    start,
    end,
    label: "",
  });
  const previousRows = await fetchLeadRows(
    previousRange.start,
    previousRange.end,
    partnerMatchers,
  );

  return {
    current: aggregateTotals(currentRows, start, end, partnerToAccount),
    previous: aggregateTotals(
      previousRows,
      previousRange.start,
      previousRange.end,
      partnerToAccount,
    ),
    dailyBreakdown: aggregateDailyBreakdown(currentRows),
    byAccount: aggregateByAccount(currentRows, partnerToAccount),
  };
}

type AppointmentRow = {
  partner_name: string | null;
  appointment_at: string;
};

export interface AppointmentAnalyticsTotals {
  totalAppointments: number;
  avgDailyAppointments: number;
  activeAccounts: number;
  dayCount: number;
}

export interface AppointmentAnalyticsDailyRow {
  date: string;
  count: number;
  sharePercent: number;
}

export interface AppointmentAnalyticsAccountRow {
  account: string;
  count: number;
}

export interface AppointmentAnalytics {
  current: AppointmentAnalyticsTotals;
  previous: AppointmentAnalyticsTotals;
  dailyBreakdown: AppointmentAnalyticsDailyRow[];
  byAccount: AppointmentAnalyticsAccountRow[];
}

function toAppointmentDateKey(appointmentAt: string): string {
  return format(
    toZonedTime(new Date(appointmentAt), APP_TIMEZONE),
    "yyyy-MM-dd",
  );
}

async function fetchAppointmentRows(
  start: Date,
  end: Date,
  partnerMatchers: string[],
): Promise<AppointmentRow[]> {
  if (partnerMatchers.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("partner_name, appointment_at")
    .gte("appointment_at", start.toISOString())
    .lte("appointment_at", end.toISOString())
    .in("partner_name", partnerMatchers);

  if (error) {
    throw new Error(`Failed to load appointments: ${error.message}`);
  }

  return data ?? [];
}

function aggregateAppointmentTotals(
  rows: AppointmentRow[],
  start: Date,
  end: Date,
  partnerToAccount: Map<string, string>,
): AppointmentAnalyticsTotals {
  const dayCount = Math.max(1, differenceInCalendarDays(end, start) + 1);
  const activeAccounts = new Set<string>();

  for (const row of rows) {
    if (!row.partner_name) {
      continue;
    }

    const account = partnerToAccount.get(row.partner_name);
    if (account) {
      activeAccounts.add(account);
    }
  }

  return {
    totalAppointments: rows.length,
    avgDailyAppointments: Math.round((rows.length / dayCount) * 100) / 100,
    activeAccounts: activeAccounts.size,
    dayCount,
  };
}

function aggregateAppointmentDailyBreakdown(
  rows: AppointmentRow[],
): AppointmentAnalyticsDailyRow[] {
  const byDate = new Map<string, number>();

  for (const row of rows) {
    const date = toAppointmentDateKey(row.appointment_at);
    byDate.set(date, (byDate.get(date) ?? 0) + 1);
  }

  const total = rows.length || 1;

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      count,
      sharePercent: Math.round((count / total) * 1000) / 10,
    }));
}

function aggregateAppointmentsByAccount(
  rows: AppointmentRow[],
  partnerToAccount: Map<string, string>,
): AppointmentAnalyticsAccountRow[] {
  const byAccount = new Map<string, number>();

  for (const row of rows) {
    if (!row.partner_name) {
      continue;
    }

    const account = partnerToAccount.get(row.partner_name) ?? "Unknown";
    byAccount.set(account, (byAccount.get(account) ?? 0) + 1);
  }

  return [...byAccount.entries()]
    .map(([account, count]) => ({ account, count }))
    .sort((a, b) => b.count - a.count);
}

export async function fetchAppointmentAnalytics(
  start: Date,
  end: Date,
): Promise<AppointmentAnalytics> {
  const enabledAccounts = await getEnabledAccounts();
  const partnerMatchers = getPartnerMatchers(enabledAccounts);
  const partnerToAccount = buildPartnerToAccountMap(enabledAccounts);

  const currentRows = await fetchAppointmentRows(start, end, partnerMatchers);
  const previousRange = getPreviousPeriod({
    preset: "custom",
    start,
    end,
    label: "",
  });
  const previousRows = await fetchAppointmentRows(
    previousRange.start,
    previousRange.end,
    partnerMatchers,
  );

  return {
    current: aggregateAppointmentTotals(
      currentRows,
      start,
      end,
      partnerToAccount,
    ),
    previous: aggregateAppointmentTotals(
      previousRows,
      previousRange.start,
      previousRange.end,
      partnerToAccount,
    ),
    dailyBreakdown: aggregateAppointmentDailyBreakdown(currentRows),
    byAccount: aggregateAppointmentsByAccount(currentRows, partnerToAccount),
  };
}