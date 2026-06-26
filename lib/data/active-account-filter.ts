import { isActiveCampaignAccount } from "@/lib/constants/active-accounts";

export function isAllowedAdAccount(accountName: string): boolean {
  return isActiveCampaignAccount(accountName);
}

export function filterAllowedAdAccounts<T extends { account_name: string }>(
  accounts: T[],
): T[] {
  return accounts.filter((account) => isAllowedAdAccount(account.account_name));
}
