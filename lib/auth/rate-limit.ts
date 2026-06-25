import { createClient } from "@/lib/supabase/server";

const MAX_FAILURES = 5;
const LOCKOUT_MINUTES = 15;

export type RateLimitResult = {
  allowed: boolean;
  retryAfterMinutes?: number;
};

/** In-process fallback when RPC is unavailable (e.g. before migration is applied). */
const memoryAttempts = new Map<string, { count: number; resetAt: number }>();

function memoryKey(email: string, ip: string): string {
  return `${email.trim().toLowerCase()}::${ip}`;
}

function checkMemoryRateLimit(email: string, ip: string): RateLimitResult {
  const key = memoryKey(email, ip);
  const now = Date.now();
  const entry = memoryAttempts.get(key);

  if (!entry || entry.resetAt <= now) {
    return { allowed: true };
  }

  if (entry.count >= MAX_FAILURES) {
    return {
      allowed: false,
      retryAfterMinutes: Math.ceil((entry.resetAt - now) / 60000),
    };
  }

  return { allowed: true };
}

function recordMemoryAttempt(email: string, ip: string, success: boolean): void {
  if (success) {
    memoryAttempts.delete(memoryKey(email, ip));
    return;
  }

  const key = memoryKey(email, ip);
  const now = Date.now();
  const entry = memoryAttempts.get(key);

  if (!entry || entry.resetAt <= now) {
    memoryAttempts.set(key, {
      count: 1,
      resetAt: now + LOCKOUT_MINUTES * 60 * 1000,
    });
    return;
  }

  entry.count += 1;
}

export async function checkRateLimit(
  email: string,
  ip: string,
): Promise<RateLimitResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("check_login_rate_limit", {
    p_email: normalizedEmail,
    p_ip: ip,
    p_max_failures: MAX_FAILURES,
    p_lockout_minutes: LOCKOUT_MINUTES,
  });

  if (error) {
    console.warn("Rate limit RPC unavailable, using memory fallback:", error.message);
    return checkMemoryRateLimit(normalizedEmail, ip);
  }

  const result = data as {
    allowed?: boolean;
    retry_after_minutes?: number;
  } | null;

  if (result?.allowed === false) {
    return {
      allowed: false,
      retryAfterMinutes: result.retry_after_minutes ?? LOCKOUT_MINUTES,
    };
  }

  return { allowed: true };
}

export async function recordLoginAttempt(
  email: string,
  ip: string,
  success: boolean,
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const supabase = await createClient();

  const { error } = await supabase.rpc("record_login_attempt", {
    p_email: normalizedEmail,
    p_ip: ip,
    p_success: success,
  });

  if (error) {
    const { error: insertError } = await supabase.from("login_attempts").insert({
      email: normalizedEmail,
      ip_address: ip,
      success,
    });

    if (insertError) {
      console.warn("Recording login attempt via DB failed, using memory fallback");
      recordMemoryAttempt(normalizedEmail, ip, success);
      return;
    }
  }

  if (!success) {
    recordMemoryAttempt(normalizedEmail, ip, success);
  } else {
    memoryAttempts.delete(memoryKey(normalizedEmail, ip));
  }
}
