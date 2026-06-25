"use client";

import Link from "next/link";
import { useActionState } from "react";
import { motion } from "framer-motion";

import {
  updatePasswordAction,
  type AuthActionState,
} from "@/lib/actions/auth";
import { cn } from "@/lib/utils/cn";

const initialState: AuthActionState = {};

function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePasswordAction,
    initialState,
  );

  return (
    <motion.form
      action={formAction}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="space-y-5"
    >
      <div className="space-y-2">
        <label
          htmlFor="password"
          className="text-sm font-medium text-foreground"
        >
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/40"
          placeholder="At least 12 characters"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="confirmPassword"
          className="text-sm font-medium text-foreground"
        >
          Confirm password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/40"
          placeholder="Repeat your password"
        />
      </div>

      {state.error ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {state.error}
        </motion.p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={cn(
          "w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition",
          "hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          pending && "cursor-not-allowed opacity-70",
        )}
      >
        {pending ? "Updating..." : "Update password"}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </motion.form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl shadow-black/20"
      >
        <div className="mb-8 space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Aplanadora
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Set a new password
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose a strong password with at least 12 characters.
          </p>
        </div>

        <ResetPasswordForm />
      </motion.div>
    </main>
  );
}
