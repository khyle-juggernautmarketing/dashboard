import { createClient } from "@/lib/supabase/server";
import type { ActivityLog, LoginHistory } from "@/lib/types/database";

const DEFAULT_LIMIT = 200;

export async function fetchLoginHistory(
  limit = DEFAULT_LIMIT,
): Promise<LoginHistory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("login_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to load login history: ${error.message}`);
  }

  return (data ?? []) as LoginHistory[];
}

export async function fetchActivityLogs(
  limit = DEFAULT_LIMIT,
): Promise<ActivityLog[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to load activity logs: ${error.message}`);
  }

  return (data ?? []) as ActivityLog[];
}
