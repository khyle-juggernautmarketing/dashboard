import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export type FetchProfilesResult = {
  profiles: Profile[];
  warning?: string;
};

export async function fetchProfilesForAdmin(): Promise<FetchProfilesResult> {
  const supabase = await createClient();

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "list_profiles_for_admin",
  );

  if (!rpcError) {
    return { profiles: (rpcData ?? []) as Profile[] };
  }

  const { data: tableData, error: tableError } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  if (!tableError) {
    return { profiles: (tableData ?? []) as Profile[] };
  }

  return {
    profiles: [],
    warning:
      "Member list is unavailable until the latest Supabase migration is applied. Run supabase/migrations/202606260006_appointments_name_and_active_accounts.sql in the Supabase SQL editor.",
  };
}

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}
