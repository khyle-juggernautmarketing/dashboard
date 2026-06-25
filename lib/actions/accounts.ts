"use server";

import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit/log";
import { syncAdAccounts, toggleAccount } from "@/lib/data/accounts";
import { createClient } from "@/lib/supabase/server";

export async function syncAccountsAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const result = await syncAdAccounts();

  await logActivity({
    action: "accounts_synced",
    userId: user?.id,
    userEmail: user?.email,
    entityType: "ad_accounts",
    metadata: {
      discovered: result.discovered,
      inserted: result.inserted,
      updated: result.updated,
      synced_at: result.syncedAt,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ad-accounts");
  revalidatePath("/dashboard/settings");

  return result;
}

export async function toggleAccountAction(accountId: string, isEnabled: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const account = await toggleAccount(accountId, isEnabled);

  await logActivity({
    action: "account_toggled",
    userId: user?.id,
    userEmail: user?.email,
    entityType: "ad_accounts",
    entityId: accountId,
    metadata: {
      account_name: account.account_name,
      is_enabled: isEnabled,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ad-accounts");
  revalidatePath("/dashboard/settings");

  return account;
}
