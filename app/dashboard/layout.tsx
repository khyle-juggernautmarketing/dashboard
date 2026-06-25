import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { DateRangeProvider } from "@/contexts/DateRangeContext";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const resolvedProfile: Profile | null =
    (profile as Profile | null) ??
    (user.email
      ? {
          id: user.id,
          email: user.email,
          role: "member",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      : null);

  return (
    <DateRangeProvider>
      <MotionProvider>
        <DashboardShell profile={resolvedProfile}>{children}</DashboardShell>
      </MotionProvider>
    </DateRangeProvider>
  );
}
