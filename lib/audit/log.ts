import { headers } from "next/headers";

import { createClient } from "@/lib/supabase/server";
import type { ActivityAction, Json, LoginHistoryAction } from "@/lib/types/database";

export async function getRequestMeta(): Promise<{
  ipAddress: string;
  userAgent: string;
}> {
  const headersList = await headers();

  const ipAddress =
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  const userAgent = headersList.get("user-agent") ?? "unknown";

  return { ipAddress, userAgent };
}

type ActivityLogInput = {
  action: ActivityAction;
  userId?: string | null;
  userEmail?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function logActivity(input: ActivityLogInput): Promise<void> {
  const supabase = await createClient();
  const meta = await getRequestMeta();

  const { error } = await supabase.rpc("insert_activity_log", {
    p_user_id: input.userId ?? null,
    p_user_email: input.userEmail ?? null,
    p_action: input.action,
    p_entity_type: input.entityType ?? null,
    p_entity_id: input.entityId ?? null,
    p_metadata: (input.metadata ?? {}) as Json,
    p_ip_address: input.ipAddress ?? meta.ipAddress,
    p_user_agent: input.userAgent ?? meta.userAgent,
  });

  if (error) {
    console.error("Failed to write activity log:", error.message);
  }
}

type LoginLogInput = {
  action: LoginHistoryAction;
  email: string;
  userId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function logLogin(input: LoginLogInput): Promise<void> {
  const supabase = await createClient();
  const meta = await getRequestMeta();

  const { error } = await supabase.rpc("insert_login_history", {
    p_user_id: input.userId ?? null,
    p_email: input.email.trim().toLowerCase(),
    p_action: input.action,
    p_ip_address: input.ipAddress ?? meta.ipAddress,
    p_user_agent: input.userAgent ?? meta.userAgent,
  });

  if (error) {
    console.error("Failed to write login history:", error.message);
  }
}
