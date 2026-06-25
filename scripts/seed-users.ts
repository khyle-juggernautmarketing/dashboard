/**
 * One-time bootstrap: creates initial dashboard users in Supabase Auth.
 * Run: npm run seed:users
 * Requires SUPABASE_SERVICE_ROLE_KEY and SEED_USER_* passwords in .env.local
 */
import { createClient } from "@supabase/supabase-js";

import type { Database } from "../lib/types/database";

const USERS = [
  {
    email: "muhammad@juggernautmarketing.com",
    passwordEnv: "SEED_USER_MUHAMMAD_PASSWORD",
    role: "member" as const,
  },
  {
    email: "khyle@juggernautmarketing.com",
    passwordEnv: "SEED_USER_KHYLE_PASSWORD",
    role: "admin" as const,
  },
  {
    email: "melvin@juggernautmarketing.com",
    passwordEnv: "SEED_USER_MELVIN_PASSWORD",
    role: "admin" as const,
  },
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment",
    );
  }

  const admin = createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  for (const user of USERS) {
    const password = process.env[user.passwordEnv];
    if (!password) {
      console.warn(`Skipping ${user.email}: ${user.passwordEnv} not set`);
      continue;
    }

    const { data: existing } = await admin.auth.admin.listUsers();
    const found = existing.users.find(
      (u) => u.email?.toLowerCase() === user.email.toLowerCase(),
    );

    if (found) {
      await admin
        .from("profiles")
        .update({ role: user.role, email: user.email })
        .eq("id", found.id);
      console.log(`Updated role for existing user: ${user.email} (${user.role})`);
      continue;
    }

    const { data, error } = await admin.auth.admin.createUser({
      email: user.email,
      password,
      email_confirm: true,
    });

    if (error) {
      console.error(`Failed to create ${user.email}:`, error.message);
      continue;
    }

    if (data.user) {
      await admin
        .from("profiles")
        .update({ role: user.role, email: user.email })
        .eq("id", data.user.id);
      console.log(`Created user: ${user.email} (${user.role})`);
    }
  }

  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
