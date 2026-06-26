import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { requireAuth } from "@/lib/auth/session";
import {
  fetchProfilesForAdmin,
  hasServiceRoleKey,
  type FetchProfilesResult,
} from "@/lib/data/profiles";
import { filterAllowedAdAccounts } from "@/lib/data/active-account-filter";
import { createClient } from "@/lib/supabase/server";
import type { AdAccount } from "@/lib/types/database";

async function fetchAdAccounts(): Promise<AdAccount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ad_accounts")
    .select("*")
    .order("account_name");

  if (error) {
    throw new Error(`Failed to load ad accounts: ${error.message}`);
  }

  return filterAllowedAdAccounts((data ?? []) as AdAccount[]);
}

async function fetchProfiles() {
  return fetchProfilesForAdmin();
}

export default async function SettingsPage() {
  const { user, profile } = await requireAuth();
  const isAdmin = profile.role === "admin";
  const accounts = await fetchAdAccounts();
  const profilesResult: FetchProfilesResult = isAdmin
    ? await fetchProfiles()
    : { profiles: [] };

  const setupWarnings = [
    profilesResult.warning,
    isAdmin && !hasServiceRoleKey()
      ? "Add SUPABASE_SERVICE_ROLE_KEY in Vercel (and .env.local) to enable Add User and password reset actions."
      : null,
  ].filter(Boolean) as string[];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage ad account visibility and team members.
        </p>
      </div>

      <SettingsTabs
        accounts={accounts}
        users={profilesResult.profiles}
        currentUserId={user.id}
        isAdmin={isAdmin}
        setupWarnings={setupWarnings}
        canManageUsers={hasServiceRoleKey()}
      />
    </main>
  );
}
