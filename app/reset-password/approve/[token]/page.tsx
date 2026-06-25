import Link from "next/link";

import {
  approvePasswordResetAction,
  denyPasswordResetAction,
} from "@/lib/actions/auth";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

type ApproveResetPageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ status?: string; intent?: string }>;
};

const statusMessages: Record<string, { tone: "success" | "error"; text: string }> =
  {
    approved: {
      tone: "success",
      text: "Password reset approved. The user will receive a reset email shortly.",
    },
    denied: {
      tone: "success",
      text: "Password reset request denied.",
    },
    error: {
      tone: "error",
      text: "Unable to process this request. It may be invalid or expired.",
    },
  };

export default async function ApproveResetPage({
  params,
  searchParams,
}: ApproveResetPageProps) {
  const { token } = await params;
  const { status, intent } = await searchParams;

  await requireAdmin(
    `/login?redirectTo=${encodeURIComponent(`/reset-password/approve/${token}`)}`,
  );

  const approveAction = approvePasswordResetAction.bind(null, token);
  const denyAction = denyPasswordResetAction.bind(null, token);
  const statusMessage = status ? statusMessages[status] : null;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-2xl shadow-black/20">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Admin review
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Password reset request
          </h1>
          <p className="text-sm text-muted-foreground">
            Approve to send a password reset email, or deny to reject the
            request.
          </p>
        </div>

        {statusMessage ? (
          <p
            className={cn(
              "mb-6 rounded-lg border px-3 py-2 text-sm",
              statusMessage.tone === "success"
                ? "border-success/30 bg-success/10 text-success"
                : "border-destructive/30 bg-destructive/10 text-destructive",
            )}
            role="status"
          >
            {statusMessage.text}
          </p>
        ) : null}

        {!status ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <form action={approveAction} className="flex-1">
              <button
                type="submit"
                className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                {intent === "deny" ? "Approve instead" : "Approve reset"}
              </button>
            </form>

            <form action={denyAction} className="flex-1">
              <button
                type="submit"
                className="w-full rounded-lg border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted/80"
              >
                Deny reset
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/dashboard"
            className="inline-flex text-sm text-primary underline-offset-4 hover:underline"
          >
            Back to dashboard
          </Link>
        )}
      </div>
    </main>
  );
}
