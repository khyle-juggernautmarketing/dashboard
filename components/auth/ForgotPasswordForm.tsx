"use client";

import Link from "next/link";
import { useActionState } from "react";
import { motion } from "framer-motion";

import {
  forgotPasswordAction,
  type AuthActionState,
} from "@/lib/actions/auth";
import { cn } from "@/lib/utils/cn";

const initialState: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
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
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/40"
          placeholder="you@company.com"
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

      {state.success ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
          role="status"
        >
          {state.success}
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
        {pending ? "Submitting..." : "Request reset"}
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
