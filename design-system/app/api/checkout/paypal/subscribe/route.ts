import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createPayPalSubscription, getPayPalConfig, PayPalError } from "@/lib/payments/paypal";
import { encodeSubscriberRef, getPayPalPlanId, isSubscriptionPlanKey } from "@/lib/payments/subscriptions";
import { isSameOrigin, json, memoryLimit, readSmallJson } from "@/lib/payments/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

/**
 * Starts a Labs Premium subscription and returns PayPal's approval link.
 * The browser only names the plan and locale; the PayPal plan id (and
 * so the price) comes from PAYPAL_PLAN_ID_MONTHLY / PAYPAL_PLAN_ID_ANNUAL.
 * A signed-in account is required: the subscription is tied to it via
 * custom_id, so access can never be claimed by another account.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ ok: false, error: "forbidden" }, 403);

  const cfg = getPayPalConfig();
  if (!cfg) return json({ ok: false, error: "disabled" }, 503);

  const body = await readSmallJson(request);
  if (!body || !isSubscriptionPlanKey(body.plan)) return json({ ok: false, error: "invalid" }, 400);
  const planId = getPayPalPlanId(body.plan);
  if (!planId) return json({ ok: false, error: "disabled" }, 503);
  const locale = body.locale === "ar" ? "ar" : "en";

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return json({ ok: false, error: "login" }, 401);

  const ip = await getClientIp();
  if (!memoryLimit(`subscribe:${ip}`, 5, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const limited = await checkRateLimit(`subscribe:${ip}`);
  if (!limited.success) return json({ ok: false, error: "rate_limited" }, 429);

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return json({ ok: false, error: "invalid" }, 400);
  const proto = request.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  try {
    const { approveUrl } = await createPayPalSubscription(
      cfg,
      planId,
      encodeSubscriberRef(user.id),
      locale,
      {
        returnUrl: `${origin}/${locale}/checkout/subscription-complete`,
        cancelUrl: `${origin}/${locale}/checkout/labs-premium?canceled=1`,
      },
      crypto.randomUUID()
    );
    console.info("[subscriptions] approval link created", cfg.mode, body.plan);
    return json({ ok: true, approveUrl, mode: cfg.mode });
  } catch (err) {
    console.error("[subscriptions] create failed", err instanceof PayPalError ? `${err.status} ${err.issue ?? ""}` : err);
    return json({ ok: false, error: "paypal_unavailable" }, 502);
  }
}
