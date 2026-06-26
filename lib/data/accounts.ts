import { isActiveCampaignAccount } from "@/lib/constants/active-accounts";
import { filterAllowedAdAccounts } from "@/lib/data/active-account-filter";
import { createClient } from "@/lib/supabase/server";
import type { AccountMetrics, AdAccount } from "@/lib/types/database";

import { fetchAccountMetrics } from "./metrics";

export interface AdAccountWithMetrics extends AdAccount {
  metrics: AccountMetrics | null;
}

export interface SyncAdAccountsResult {
  discovered: number;
  inserted: number;
  updated: number;
  syncedAt: string;
}

export async function getAdAccounts(
  start: Date,
  end: Date,
): Promise<AdAccountWithMetrics[]> {
  const supabase = await createClient();
  const { data: accounts, error } = await supabase
    .from("ad_accounts")
    .select("*")
    .order("account_name");

  if (error) {
    throw new Error(`Failed to load ad accounts: ${error.message}`);
  }

  const metrics = await fetchAccountMetrics(start, end);
  const metricsByAccount = new Map(
    metrics.map((metric) => [metric.account_name, metric]),
  );

  return filterAllowedAdAccounts(
    (accounts ?? []).map((account) => ({
      ...(account as AdAccount),
      metrics: metricsByAccount.get((account as AdAccount).account_name) ?? null,
    })),
  );
}

export async function syncAdAccounts(): Promise<SyncAdAccountsResult> {
  const supabase = await createClient();
  const { data: campaigns, error: campaignsError } = await supabase
    .from("campaigns")
    .select("account_name");

  if (campaignsError) {
    throw new Error(
      `Failed to discover campaign accounts: ${campaignsError.message}`,
    );
  }

  const discoveredNames = [
    ...new Set(
      (campaigns ?? []).map((row) => (row as { account_name: string }).account_name),
    ),
  ];
  const syncedAt = new Date().toISOString();

  const { data: existingAccounts, error: existingError } = await supabase
    .from("ad_accounts")
    .select("account_name");

  if (existingError) {
    throw new Error(
      `Failed to load existing ad accounts: ${existingError.message}`,
    );
  }

  const existingNames = new Set(
    (existingAccounts ?? []).map(
      (account) => (account as { account_name: string }).account_name,
    ),
  );
  const newNames = discoveredNames.filter((name) => !existingNames.has(name));

  if (newNames.length > 0) {
    const { error: insertError } = await supabase.from("ad_accounts").insert(
      newNames.map((account_name) => ({
        account_name,
        is_enabled: isActiveCampaignAccount(account_name),
        last_synced_at: syncedAt,
      })) as never,
    );

    if (insertError) {
      throw new Error(`Failed to insert ad accounts: ${insertError.message}`);
    }
  }

  if (discoveredNames.length > 0) {
    const { error: updateError } = await supabase
      .from("ad_accounts")
      .update({ last_synced_at: syncedAt } as never)
      .in("account_name", discoveredNames);

    if (updateError) {
      throw new Error(`Failed to update sync timestamps: ${updateError.message}`);
    }
  }

  return {
    discovered: discoveredNames.length,
    inserted: newNames.length,
    updated: discoveredNames.length - newNames.length,
    syncedAt,
  };
}

export interface EnabledAccountFilter {
  account_name: string;
  partner_aliases: string[];
}

export async function getEnabledAccountFilters(): Promise<EnabledAccountFilter[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ad_accounts")
    .select("account_name, partner_aliases")
    .eq("is_enabled", true)
    .order("account_name");

  if (error) {
    throw new Error(`Failed to load enabled accounts: ${error.message}`);
  }

  return filterAllowedAdAccounts((data ?? []) as EnabledAccountFilter[]);
}

export function getPartnerMatchers(
  accounts: EnabledAccountFilter[],
  accountName?: string | null,
): string[] {
  if (accountName) {
    const account = accounts.find((row) => row.account_name === accountName);
    if (!account) {
      return [];
    }

    return [account.account_name, ...(account.partner_aliases ?? [])];
  }

  const matchers = new Set<string>();
  for (const account of accounts) {
    matchers.add(account.account_name);
    for (const alias of account.partner_aliases ?? []) {
      matchers.add(alias);
    }
  }

  return [...matchers];
}

export async function toggleAccount(
  accountId: string,
  isEnabled: boolean,
): Promise<AdAccount> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ad_accounts")
    .update({ is_enabled: isEnabled } as never)
    .eq("id", accountId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to toggle ad account: ${error.message}`);
  }

  return data as AdAccount;
}
