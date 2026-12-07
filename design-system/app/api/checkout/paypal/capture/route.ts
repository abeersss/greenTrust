import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { isOfferKey, PAID_OFFERS } from "@/lib/payments/offers";
import {
  capturePayPalOrder,
  getPayPalConfig,
  getPayPalOrder,
  isPayPalOrderId,
  PayPalError,
  type PayPalOrder,
} from "@/lib/payments/paypal";
import { recordCompletedPayment } from "@/lib/payments/record";
import { isSameOrigin, json, memoryLimit, readSmallJson } from "@/lib/payments/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 25;

function firstCapture(order: PayPalOrder) {
  return order.purchase_units?.[0]?.payments?.captures?.[0];
}

/**
 * Captures an approved PayPal order. Before capturing it re-reads the
 * order from PayPal and checks that it is one of our offers at exactly
 * the catalogue price in USD; after capturing it checks the captured
 * amount again. Safe to call twice: an already-captured order is
 * reported, not captured again.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ ok: false, error: "forbidden" }, 403);

  const cfg = getPayPalConfig();
  if (!cfg) return json({ ok: false, error: "disabled" }, 503);

  const ip = await getClientIp();
  if (!memoryLimit(`checkout:capture:${ip}`, 10, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const limited = await checkRateLimit(`checkout:capture:${ip}`);
  if (!limited.success) return json({ ok: false, error: "rate_limited" }, 429);

  const body = await readSmallJson(request);
  if (!body || !isPayPalOrderId(body.orderId)) return json({ ok: false, error: "invalid" }, 400);
  const orderId = body.orderId;

  try {
    const order = await getPayPalOrder(cfg, orderId);
    const unit = order.purchase_units?.[0];
    const offerKey = unit?.custom_id;
    if (!isOfferKey(offerKey)) return json({ ok: false, error: "mismatch" }, 400);
    const offer = PAID_OFFERS[offerKey];
    if (unit?.amount?.currency_code !== "USD" || unit.amount.value !== offer.priceUsd) {
      return json({ ok: false, error: "mismatch" }, 400);
    }

    let final = order;
    if (order.status === "APPROVED") {
      final = await capturePayPalOrder(cfg, orderId);
    } else if (order.status !== "COMPLETED") {
      return json({ ok: false, error: "not_approved", offer: offer.key }, 409);
    }

    const capture = firstCapture(final);
    if (!capture) return json({ ok: false, error: "not_captured", offer: offer.key }, 502);
    if (capture.amount?.currency_code !== "USD" || capture.amount.value !== offer.priceUsd) {
      console.error("[checkout] captured amount differs from catalogue", orderId, capture.amount);
      return json({ ok: false, error: "mismatch" }, 400);
    }

    if (capture.status === "COMPLETED") {
      await recordCompletedPayment({
        mode: cfg.mode,
        offer,
        paypalOrderId: orderId,
        captureId: capture.id,
        amountUsd: capture.amount.value,
        payerEmail: final.payer?.email_address ?? null,
      });
    }

    return json({
      ok: true,
      status: capture.status === "COMPLETED" ? "completed" : "pending",
      offer: offer.key,
      reference: capture.id,
      mode: cfg.mode,
    });
  } catch (err) {
    if (err instanceof PayPalError && err.issue === "INSTRUMENT_DECLINED") {
      return json({ ok: false, error: "declined" }, 402);
    }
    console.error("[checkout] capture failed", err instanceof PayPalError ? `${err.status} ${err.issue ?? ""}` : err);
    return json({ ok: false, error: "paypal_unavailable" }, 502);
  }
}
