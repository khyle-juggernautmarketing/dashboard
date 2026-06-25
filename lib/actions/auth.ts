"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { getRequestMeta, logActivity, logLogin } from "@/lib/audit/log";
import {
  approveReset,
  completeResetRequest,
  createResetRequest,
  denyReset,
} from "@/lib/auth/password-reset";
import { checkRateLimit, recordLoginAttempt } from "@/lib/auth/rate-limit";
import { getProfile, requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";
const GENERIC_FORM_ERROR = "Something went wrong. Please try again.";
const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email, your request has been submitted.";

export type AuthActionState = {
  error?: string;
  success?: string;
};

function getRedirectTarget(formData: FormData): string {
  const redirectTo = formData.get("redirectTo");

  if (typeof redirectTo === "string" && redirectTo.startsWith("/dashboard")) {
    return redirectTo;
  }

  return "/dashboard";
}

export async function loginAction(
  _prevState: AuthActionState | null,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const { ipAddress, userAgent } = await getRequestMeta();

  if (!email || !password) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const rateLimit = await checkRateLimit(email, ipAddress);

  if (!rateLimit.allowed) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    await recordLoginAttempt(email, ipAddress, false);
    await logActivity({
      action: "login_failed",
      userEmail: email,
      metadata: { reason: "invalid_credentials" },
      ipAddress,
      userAgent,
    });

    return { error: GENERIC_LOGIN_ERROR };
  }

  const profile = await getProfile(data.user.id);

  if (!profile) {
    await supabase.auth.signOut();
    await recordLoginAttempt(email, ipAddress, false);
    return { error: GENERIC_LOGIN_ERROR };
  }

  await recordLoginAttempt(email, ipAddress, true);
  await logLogin({
    action: "login",
    email,
    userId: data.user.id,
    ipAddress,
    userAgent,
  });
  await logActivity({
    action: "login",
    userId: data.user.id,
    userEmail: email,
    ipAddress,
    userAgent,
  });

  redirect(getRedirectTarget(formData));
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { ipAddress, userAgent } = await getRequestMeta();

  if (user?.email) {
    await logLogin({
      action: "logout",
      email: user.email,
      userId: user.id,
      ipAddress,
      userAgent,
    });
    await logActivity({
      action: "logout",
      userId: user.id,
      userEmail: user.email,
      ipAddress,
      userAgent,
    });
  }

  await supabase.auth.signOut();
  redirect("/login");
}

export async function forgotPasswordAction(
  _prevState: AuthActionState | null,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const { ipAddress, userAgent } = await getRequestMeta();

  if (!email) {
    return { error: GENERIC_FORM_ERROR };
  }

  try {
    const { requestId } = await createResetRequest(email, {
      ipAddress,
      userAgent,
    });

    await logActivity({
      action: "password_reset_requested",
      userEmail: email,
      entityType: "password_reset_request",
      entityId: requestId,
      metadata: { requester_email: email },
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error("Forgot password request failed:", error);
    return { error: GENERIC_FORM_ERROR };
  }

  return { success: GENERIC_SUCCESS_MESSAGE };
}

export async function approvePasswordResetAction(
  token: string,
): Promise<void> {
  const { user, profile } = await requireAdmin(
    `/login?redirectTo=${encodeURIComponent(`/reset-password/approve/${token}`)}`,
  );
  const { ipAddress, userAgent } = await getRequestMeta();

  try {
    const request = await approveReset(token, user.id);

    await logActivity({
      action: "password_reset_approved",
      userId: user.id,
      userEmail: profile.email,
      entityType: "password_reset_request",
      entityId: request.id,
      metadata: { requester_email: request.requester_email },
      ipAddress,
      userAgent,
    });

    revalidatePath(`/reset-password/approve/${token}`);
    redirect(`/reset-password/approve/${token}?status=approved`);
  } catch {
    redirect(`/reset-password/approve/${token}?status=error`);
  }
}

export async function denyPasswordResetAction(token: string): Promise<void> {
  const { user, profile } = await requireAdmin(
    `/login?redirectTo=${encodeURIComponent(`/reset-password/approve/${token}`)}`,
  );
  const { ipAddress, userAgent } = await getRequestMeta();

  try {
    const request = await denyReset(token, user.id);

    await logActivity({
      action: "password_reset_denied",
      userId: user.id,
      userEmail: profile.email,
      entityType: "password_reset_request",
      entityId: request.id,
      metadata: { requester_email: request.requester_email },
      ipAddress,
      userAgent,
    });

    revalidatePath(`/reset-password/approve/${token}`);
    redirect(`/reset-password/approve/${token}?status=denied`);
  } catch {
    redirect(`/reset-password/approve/${token}?status=error`);
  }
}

export async function updatePasswordAction(
  _prevState: AuthActionState | null,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 12) {
    return { error: "Password must be at least 12 characters." };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { error: GENERIC_FORM_ERROR };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: GENERIC_FORM_ERROR };
  }

  const { ipAddress, userAgent } = await getRequestMeta();

  await completeResetRequest(user.email);
  await logActivity({
    action: "password_reset_completed",
    userId: user.id,
    userEmail: user.email,
    ipAddress,
    userAgent,
  });

  redirect("/dashboard");
}
