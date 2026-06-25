import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function getProfile(userId?: string): Promise<Profile | null> {
  const supabase = await createClient();
  const id = userId ?? (await getCurrentUser())?.id;

  if (!id) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as Profile;
}

export async function requireAuth(redirectTo = "/login"): Promise<{
  user: User;
  profile: Profile;
}> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(redirectTo);
  }

  const profile = await getProfile(user.id);

  if (!profile) {
    redirect(redirectTo);
  }

  return { user, profile };
}

export async function requireAdmin(redirectTo = "/login"): Promise<{
  user: User;
  profile: Profile;
}> {
  const { user, profile } = await requireAuth(redirectTo);

  if (profile.role !== "admin") {
    redirect("/dashboard");
  }

  return { user, profile };
}
