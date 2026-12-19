import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { isOfferKey, PAID_OFFERS } from "@/lib/payments/offers";
import { createPayPalOrder, getPayPalConfig, PayPalError } from "@/lib/payments/paypal";
import { isSameOrigin, json, memoryLimit, readSmallJson } from "@/lib/payments/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

/**
 * Creates a PayPal order for one fixed-price offer and returns the
 * PayPal approval link. The browser only names the offer and locale;
 * the price always comes from lib/payments/offers.ts.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ ok: false, error: "forbidden" }, 403);

  const cfg = getPayPalConfig();
  if (!cfg) return json({ ok: false, error: "disabled" }, 503);

  const ip = await getClientIp();
  if (!memoryLimit(`checkout:create:${ip}`, 5, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const limited = await checkRateLimit(`checkout:create:${ip}`);
  if (!limited.success) return json({ ok: false, error: "rate_limited" }, 429);

  const body = await readSmallJson(request);
  if (!body || !isOfferKey(body.offer)) return json({ ok: false, error: "invalid" }, 400);
  const locale = body.locale === "ar" ? "ar" : "en";
  const offer = PAID_OFFERS[body.offer];

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return json({ ok: false, error: "invalid" }, 400);
  const proto = request.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  try {
    const { approveUrl } = await createPayPalOrder(
      cfg,
      offer,
      {
        returnUrl: `${origin}/${locale}/checkout/complete`,
        cancelUrl: `${origin}/${locale}/checkout/${offer.key}?canceled=1`,
      },
      crypto.randomUUID()
    );
    return json({ ok: true, approveUrl, mode: cfg.mode });
  } catch (err) {
    console.error("[checkout] create failed", err instanceof PayPalError ? `${err.status} ${err.issue ?? ""}` : err);
    return json({ ok: false, error: "paypal_unavailable" }, 502);
  }
}
