"use server";

import { revalidatePath } from "next/cache";

import { getRequestMeta, logActivity } from "@/lib/audit/log";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types/database";

export type UserActionState = {
  error?: string;
  success?: string;
};

function getAppUrl(): string {
  return process.env.APP_URL ?? "http://127.0.0.1:3100";
}

async function sendRecoveryEmail(email: string): Promise<void> {
  const admin = createAdminClient();
  const redirectTo = `${getAppUrl()}/auth/callback?next=/auth/reset-password`;

  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo },
  });

  if (error || !data.properties?.action_link) {
    throw new Error(error?.message ?? "Failed to generate recovery link");
  }

  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.info("[email:dev] password reset", {
      to: email,
      link: data.properties.action_link,
    });
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Aplanadora <onboarding@resend.dev>",
      to: email,
      subject: "Reset your Aplanadora password",
      html: `
        <p>An administrator sent you a password reset link:</p>
        <p><a href="${data.properties.action_link}">Set a new password</a></p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Email delivery failed: ${body}`);
  }
}

export async function addUserAction(
  _prevState: UserActionState | null,
  formData: FormData,
): Promise<UserActionState> {
  const { user, profile } = await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "member") as UserRole;
  const { ipAddress, userAgent } = await getRequestMeta();

  if (!email || password.length < 12) {
    return { error: "Email and a password of at least 12 characters are required." };
  }

  if (role !== "admin" && role !== "member") {
    return { error: "Invalid role selected." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Failed to create user." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: data.user.id,
    email,
    role,
  } as never);

  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: profileError.message };
  }

  await logActivity({
    action: "user_created",
    userId: user.id,
    userEmail: profile.email,
    entityType: "profiles",
    entityId: data.user.id,
    metadata: { email, role },
    ipAddress,
    userAgent,
  });

  revalidatePath("/dashboard/settings");

  return { success: `User ${email} created.` };
}

export async function changeRoleAction(
  userId: string,
  role: UserRole,
): Promise<UserActionState> {
  const { user, profile } = await requireAdmin();
  const { ipAddress, userAgent } = await getRequestMeta();

  if (role !== "admin" && role !== "member") {
    return { error: "Invalid role selected." };
  }

  if (userId === user.id && role !== "admin") {
    return { error: "You cannot remove your own admin role." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ role } as never)
    .eq("id", userId)
    .select("email")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to update role." };
  }

  await logActivity({
    action: "role_changed",
    userId: user.id,
    userEmail: profile.email,
    entityType: "profiles",
    entityId: userId,
    metadata: { email: data.email, role },
    ipAddress,
    userAgent,
  });

  revalidatePath("/dashboard/settings");

  return { success: `Role updated for ${data.email}.` };
}

export async function removeUserAction(userId: string): Promise<UserActionState> {
  const { user, profile } = await requireAdmin();
  const { ipAddress, userAgent } = await getRequestMeta();

  if (userId === user.id) {
    return { error: "You cannot remove your own account." };
  }

  const admin = createAdminClient();
  const { data: targetProfile, error: profileError } = await admin
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return { error: profileError.message };
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  await logActivity({
    action: "user_removed",
    userId: user.id,
    userEmail: profile.email,
    entityType: "profiles",
    entityId: userId,
    metadata: { email: targetProfile?.email ?? userId },
    ipAddress,
    userAgent,
  });

  revalidatePath("/dashboard/settings");

  return { success: "User removed." };
}

export async function sendPasswordResetAction(
  email: string,
): Promise<UserActionState> {
  const { user, profile } = await requireAdmin();
  const normalizedEmail = email.trim().toLowerCase();
  const { ipAddress, userAgent } = await getRequestMeta();

  if (!normalizedEmail) {
    return { error: "Email is required." };
  }

  try {
    await sendRecoveryEmail(normalizedEmail);
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to send reset email.",
    };
  }

  await logActivity({
    action: "admin_password_reset",
    userId: user.id,
    userEmail: profile.email,
    entityType: "profiles",
    metadata: { email: normalizedEmail },
    ipAddress,
    userAgent,
  });

  return { success: `Password reset email sent to ${normalizedEmail}.` };
}
