import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl shadow-black/20">
        <div className="mb-8 space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Aplanadora
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Forgot password
          </h1>
          <p className="text-sm text-muted-foreground">
            Submit your email and an admin will review your reset request.
          </p>
        </div>

        <ForgotPasswordForm />
      </div>
    </main>
  );
}
