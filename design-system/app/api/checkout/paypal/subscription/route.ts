import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPayPalConfig, getPayPalSubscription, PayPalError } from "@/lib/payments/paypal";
import { isPayPalSubscriptionId } from "@/lib/payments/subscriptions";
import { applySubscriptionState, readSubscription } from "@/lib/payments/subscription-record";
import { isSameOrigin, json, memoryLimit, readSmallJson } from "@/lib/payments/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

/**
 * Called by /{locale}/checkout/subscription-complete after PayPal sends
 * the buyer back with ?subscription_id=I-... . Re-reads the subscription
 * from PayPal and only accepts it if it is one of our Labs Premium plans
 * AND was started by the account that is signed in now. The webhook
 * (BILLING.SUBSCRIPTION.*) applies the same state independently, so a
 * buyer who closes the tab still gets access.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ ok: false, error: "forbidden" }, 403);

  const cfg = getPayPalConfig();
  if (!cfg) return json({ ok: false, error: "disabled" }, 503);

  const body = await readSmallJson(request);
  if (!body || !isPayPalSubscriptionId(body.subscriptionId)) return json({ ok: false, error: "invalid" }, 400);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return json({ ok: false, error: "login" }, 401);

  const ip = await getClientIp();
  if (!memoryLimit(`subscription:${ip}`, 10, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const limited = await checkRateLimit(`subscription:${ip}`);
  if (!limited.success) return json({ ok: false, error: "rate_limited" }, 429);

  try {
    const sub = await getPayPalSubscription(cfg, body.subscriptionId);
    const ctx = readSubscription(sub);
    if (!ctx || ctx.userId !== user.id.toLowerCase()) {
      console.warn("[subscriptions] confirm refused: not ours or other account", sub.id, sub.plan_id ?? "-");
      return json({ ok: false, error: "mismatch" }, 400);
    }
    let recorded: string = "not_saved";
    try {
      recorded = await applySubscriptionState(cfg.mode, sub, "return");
    } catch (err) {
      // PayPal already has the subscription; the webhook will save it later.
      console.error("[subscriptions] confirmed but not saved; webhook will retry", sub.id, err);
    }
    return json({
      ok: true,
      status: ctx.status === "active" ? "active" : ctx.status === "pending" ? "pending" : "inactive",
      plan: ctx.planKey,
      reference: sub.id,
      recorded,
      mode: cfg.mode,
    });
  } catch (err) {
    if (err instanceof PayPalError && err.status === 404) return json({ ok: false, error: "not_found" }, 404);
    console.error("[subscriptions] confirm failed", err instanceof PayPalError ? `${err.status} ${err.issue ?? ""}` : err);
    return json({ ok: false, error: "paypal_unavailable" }, 502);
  }
}
