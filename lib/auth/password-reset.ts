import { createHash, randomBytes } from "crypto";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PasswordResetRequest } from "@/lib/types/database";

const RESET_REQUEST_TTL_HOURS = 24;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateApprovalToken(): string {
  return randomBytes(32).toString("hex");
}

function getAppUrl(): string {
  return process.env.APP_URL ?? "http://127.0.0.1:3100";
}

async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.info("[email:dev]", { to, subject, html });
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
      to,
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Email delivery failed: ${body}`);
  }
}

async function notifyAdminsOfResetRequest(
  requesterEmail: string,
  approvalToken: string,
): Promise<void> {
  const supabase = await createClient();
  const { data: admins, error } = await supabase.rpc("get_admin_emails");

  if (error) {
    throw new Error(error.message);
  }

  const approveUrl = `${getAppUrl()}/reset-password/approve/${approvalToken}`;
  const denyUrl = `${getAppUrl()}/reset-password/approve/${approvalToken}?intent=deny`;

  const adminEmails = (admins as string[] | null) ?? [];

  if (adminEmails.length === 0) {
    console.info("[password-reset] No admins found. Approval URL:", approveUrl);
    return;
  }

  await Promise.all(
    adminEmails.map((adminEmail) =>
      sendEmail({
        to: adminEmail,
        subject: "Password reset approval required",
        html: `
          <p>A password reset was requested for <strong>${requesterEmail}</strong>.</p>
          <p><a href="${approveUrl}">Approve reset</a> · <a href="${denyUrl}">Deny reset</a></p>
          <p>This link expires in ${RESET_REQUEST_TTL_HOURS} hours.</p>
        `,
      }),
    ),
  );
}

async function sendRecoveryEmail(email: string): Promise<void> {
  const redirectTo = `${getAppUrl()}/auth/callback?next=/auth/reset-password`;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });

    if (!error && data.properties?.action_link) {
      await sendEmail({
        to: email,
        subject: "Reset your Aplanadora password",
        html: `
          <p>You can reset your password using the link below:</p>
          <p><a href="${data.properties.action_link}">Set a new password</a></p>
          <p>If you did not request this, you can ignore this email.</p>
        `,
      });
      return;
    }
  } catch {
    // Fall through to resetPasswordForEmail when service role is unavailable.
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    throw new Error(error.message);
  }

  console.info("[password-reset] Recovery email requested for:", email);
}

export type CreateResetRequestResult = {
  requestId: string;
  approvalToken: string;
};

export async function createResetRequest(
  email: string,
  meta: { ipAddress?: string; userAgent?: string },
): Promise<CreateResetRequestResult> {
  const supabase = await createClient();
  const normalizedEmail = email.trim().toLowerCase();
  const approvalToken = generateApprovalToken();
  const expiresAt = new Date(
    Date.now() + RESET_REQUEST_TTL_HOURS * 60 * 60 * 1000,
  ).toISOString();

  const { data: requestId, error } = await supabase.rpc(
    "create_password_reset_request",
    {
      p_email: normalizedEmail,
      p_token_hash: hashToken(approvalToken),
      p_expires_at: expiresAt,
      p_ip_address: meta.ipAddress ?? null,
      p_user_agent: meta.userAgent ?? null,
    },
  );

  if (error || !requestId) {
    throw new Error(error?.message ?? "Failed to create reset request");
  }

  await notifyAdminsOfResetRequest(normalizedEmail, approvalToken);

  return { requestId: String(requestId), approvalToken };
}

async function getPendingRequestByToken(
  token: string,
): Promise<PasswordResetRequest | null> {
  const supabase = await createClient();
  const tokenHash = hashToken(token);

  const { data, error } = await supabase.rpc("get_pending_reset_by_token", {
    p_token_hash: tokenHash,
  });

  if (error) {
    throw new Error(error.message);
  }

  const rows = data as PasswordResetRequest[] | null;
  return rows?.[0] ?? null;
}

export async function approveReset(
  token: string,
  adminUserId: string,
): Promise<PasswordResetRequest> {
  const request = await getPendingRequestByToken(token);

  if (!request) {
    throw new Error("Invalid or expired reset request");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_password_reset_request", {
    p_id: request.id,
    p_status: "approved",
    p_actor_id: adminUserId,
  });

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to approve reset request");
  }

  const approved = data as PasswordResetRequest;
  await sendRecoveryEmail(approved.requester_email);

  return approved;
}

export async function denyReset(
  token: string,
  adminUserId: string,
): Promise<PasswordResetRequest> {
  const request = await getPendingRequestByToken(token);

  if (!request) {
    throw new Error("Invalid or expired reset request");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_password_reset_request", {
    p_id: request.id,
    p_status: "denied",
    p_actor_id: adminUserId,
  });

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to deny reset request");
  }

  return data as PasswordResetRequest;
}

export async function completeResetRequest(email: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_password_reset_requests", {
    p_email: email.trim().toLowerCase(),
  });

  if (error) {
    console.error("Failed to complete reset request:", error.message);
  }
}
