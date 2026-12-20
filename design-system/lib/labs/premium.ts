import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LABS_PREMIUM_ENTITLEMENT } from "@/lib/payments/subscriptions";

/**
 * Premium lock (backlog task 27, Dr. Abeer 19 Dec 2026: Labs Premium
 * gives access to premium labs; the first one is "Network Guardian:
 * CISSP Castle"). Free labs stay free; only labs wrapped in
 * <PremiumLabGate> need this.
 *
 * Access comes ONLY from user_entitlements rows (written by
 * lib/payments/subscription-record.ts for live PayPal subscriptions,
 * or by an admin as source 'manual_grant'). A row counts while
 * expires_at is null (active subscription) or still in the future
 * (cancelled, paid period not over yet).
 *
 * Reads go through the RLS-scoped server client, never the service
 * role: policy user_entitlements_isolation already limits a user to
 * their own rows, and entitlements is public-read. We still filter by
 * user_id explicitly because the founder (is_platform_admin) can read
 * every row. Any database error = NO access (fail closed) + a log line.
 */

export type PremiumAccess =
  | { active: true; via: "subscription" | "one_time_purchase" | "manual_grant"; expiresAt: string | null }
  | { active: true; via: "founder"; expiresAt: null }
  | { active: false };

interface EntitlementRow {
  source: "subscription" | "one_time_purchase" | "manual_grant";
  expires_at: string | null;
}

/** Pure rule, exported for tests: the best currently valid row, or null. */
export function pickActiveEntitlement(rows: EntitlementRow[], now: Date = new Date()): EntitlementRow | null {
  const nowMs = now.getTime();
  const valid = rows.filter((r) => {
    if (r.expires_at === null) return true;
    const t = Date.parse(r.expires_at);
    return Number.isFinite(t) && t > nowMs;
  });
  if (valid.length === 0) return null;
  // Open-ended access wins; otherwise the one that lasts longest.
  return valid.sort((a, b) => {
    if (a.expires_at === null) return -1;
    if (b.expires_at === null) return 1;
    return Date.parse(b.expires_at) - Date.parse(a.expires_at);
  })[0]!;
}

/** True if the user currently holds the entitlement (e.g. "labs_premium_content"). */
export async function hasEntitlement(userId: string, key: string): Promise<boolean> {
  const row = await readActiveEntitlement(userId, key);
  return row !== null;
}

async function readActiveEntitlement(userId: string, key: string): Promise<EntitlementRow | null> {
  if (!userId) return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("user_entitlements")
      .select("source, expires_at, entitlements!inner(key)")
      .eq("user_id", userId)
      .eq("entitlements.key", key);
    if (error) {
      console.error("[premium] entitlement read failed, treating as no access", key, error.message);
      return null;
    }
    return pickActiveEntitlement((data ?? []) as unknown as EntitlementRow[]);
  } catch (err) {
    console.error("[premium] entitlement read threw, treating as no access", key, err instanceof Error ? err.message : err);
    return null;
  }
}

async function isFounder(userId: string): Promise<boolean> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("profiles").select("platform_role").eq("id", userId).maybeSingle();
    return data?.platform_role === "admin";
  } catch {
    return false;
  }
}

/**
 * Labs Premium access for one signed-in user. The founder account
 * (profiles.platform_role = 'admin', same rule as requireFounder) can
 * always open premium labs so Dr. Abeer can review them without
 * paying; this is shown as "Founder access", never as a subscription.
 */
export async function getLabsPremiumAccess(userId: string): Promise<PremiumAccess> {
  const row = await readActiveEntitlement(userId, LABS_PREMIUM_ENTITLEMENT);
  if (row) return { active: true, via: row.source, expiresAt: row.expires_at };
  if (await isFounder(userId)) return { active: true, via: "founder", expiresAt: null };
  return { active: false };
}
