import { getClientIp } from "@/lib/request-ip";
import {
  getPayPalConfig,
  getPayPalSubscription,
  getPayPalWebhookId,
  PAYPAL_SIGNATURE_HEADERS,
  PayPalError,
  verifyPayPalWebhookSignature,
} from "@/lib/payments/paypal";
import {
  handleVerifiedEvent,
  isPayPalWebhookEvent,
  subscriptionIdFromEvent,
  summarizeEvent,
} from "@/lib/payments/webhook";
import { applySubscriptionState } from "@/lib/payments/subscription-record";
import { json, memoryLimit } from "@/lib/payments/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

const MAX_BODY_BYTES = 64_000;

/**
 * PayPal webhook for refunds and disputes.
 *
 * OFF (503) unless checkout is on (lib/payments/paypal.ts) AND
 * PAYPAL_WEBHOOK_ID is set. Every delivery is checked with PayPal's
 * verify-webhook-signature API before anything is read from it; a
 * missing or bad signature is answered 400 and nothing else happens.
 * Sandbox deliveries are only logged ("[paypal-webhook]" lines in the
 * Vercel runtime logs), never saved and never emailed.
 *
 * PayPal URL to register: https://cyberabeer.com/api/checkout/paypal/webhook
 * Events: PAYMENT.CAPTURE.REFUNDED, PAYMENT.CAPTURE.REVERSED,
 *         CUSTOMER.DISPUTE.CREATED, CUSTOMER.DISPUTE.UPDATED, CUSTOMER.DISPUTE.RESOLVED
 * Labs Premium (task 11): BILLING.SUBSCRIPTION.ACTIVATED, .RE-ACTIVATED,
 *         .UPDATED, .CANCELLED, .SUSPENDED, .EXPIRED, .PAYMENT.FAILED and
 *         PAYMENT.SALE.COMPLETED (renewals). For these the subscription is
 *         re-read from PayPal; sandbox = "[subscriptions]" log lines only.
 */
export async function POST(request: Request) {
  const cfg = getPayPalConfig();
  const webhookId = getPayPalWebhookId();
  if (!cfg || !webhookId) return json({ ok: false, error: "disabled" }, 503);

  const ip = await getClientIp();
  if (!memoryLimit(`paypal-webhook:${ip}`, 60, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);

  if (PAYPAL_SIGNATURE_HEADERS.some((h) => !request.headers.get(h))) {
    console.warn("[paypal-webhook] rejected: signature headers missing", ip);
    return json({ ok: false, error: "unsigned" }, 400);
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413);

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "invalid" }, 400);
  }
  if (!isPayPalWebhookEvent(event)) return json({ ok: false, error: "invalid" }, 400);

  let verified = false;
  try {
    verified = await verifyPayPalWebhookSignature(cfg, webhookId, request.headers, event);
  } catch (err) {
    // PayPal itself unreachable or refused the check: let PayPal retry later.
    console.error("[paypal-webhook] verification call failed", err instanceof PayPalError ? err.status : err);
    return json({ ok: false, error: "paypal_unavailable" }, 502);
  }
  if (!verified) {
    console.warn("[paypal-webhook] rejected: bad signature", event.event_type, event.id, ip);
    return json({ ok: false, error: "bad_signature" }, 400);
  }

  const subscriptionId = subscriptionIdFromEvent(event);
  if (subscriptionId) {
    try {
      const sub = await getPayPalSubscription(cfg, subscriptionId);
      const result = await applySubscriptionState(cfg.mode, sub, "webhook");
      console.info("[paypal-webhook] subscription event", event.event_type, event.id, result);
      return json({ ok: true, result });
    } catch (err) {
      console.error("[paypal-webhook] subscription event not applied; PayPal will retry", event.id, err);
      return json({ ok: false, error: "not_saved" }, 500);
    }
  }

  try {
    const result = await handleVerifiedEvent(cfg.mode, summarizeEvent(event));
    return json({ ok: true, result });
  } catch (err) {
    console.error("[paypal-webhook] verified event not saved; PayPal will retry", event.id, err);
    return json({ ok: false, error: "not_saved" }, 500);
  }
}
