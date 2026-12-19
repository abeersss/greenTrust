import "server-only";
import type { PaidOffer } from "./offers";

/**
 * PayPal Checkout (Orders API v2), server side only.
 *
 * Switched OFF unless these Vercel variables are set:
 *   PAYPAL_ENV            "sandbox" (test money) or "live"
 *   PAYPAL_CLIENT_ID      from developer.paypal.com > Apps & Credentials
 *   PAYPAL_CLIENT_SECRET  same place; server only, never NEXT_PUBLIC_
 * "live" also needs PAYPAL_LIVE_APPROVED=true, a deliberate second
 * switch so real money can only flow after Dr. Abeer approves it.
 *
 * Flow (no PayPal script on our pages, so the site CSP is unchanged):
 *   1. /api/checkout/paypal/create makes an order with the price taken
 *      from lib/payments/offers.ts and returns PayPal's approval link.
 *   2. The buyer approves on paypal.com and is sent back to
 *      /{locale}/checkout/complete?token=<order id>.
 *   3. That page calls /api/checkout/paypal/capture, which re-reads the
 *      order from PayPal, checks offer and amount, then captures.
 */

export type PayPalMode = "sandbox" | "live";

export interface PayPalConfig {
  mode: PayPalMode;
  clientId: string;
  clientSecret: string;
  apiBase: string;
}

export function getPayPalConfig(): PayPalConfig | null {
  const env = process.env.PAYPAL_ENV?.trim().toLowerCase();
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  if (env === "sandbox") {
    return { mode: "sandbox", clientId, clientSecret, apiBase: "https://api-m.sandbox.paypal.com" };
  }
  if (env === "live" && process.env.PAYPAL_LIVE_APPROVED?.trim() === "true") {
    return { mode: "live", clientId, clientSecret, apiBase: "https://api-m.paypal.com" };
  }
  return null;
}

/** What the pages may know: on/off and test mode. Never the credentials. */
export function getCheckoutStatus(): { enabled: boolean; mode: PayPalMode | null } {
  const cfg = getPayPalConfig();
  return { enabled: cfg !== null, mode: cfg?.mode ?? null };
}

export class PayPalError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly issue?: string
  ) {
    super(message);
  }
}

let cachedToken: { value: string; expiresAt: number; key: string } | null = null;

async function getAccessToken(cfg: PayPalConfig): Promise<string> {
  const key = `${cfg.mode}:${cfg.clientId}`;
  if (cachedToken && cachedToken.key === key && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }
  const res = await fetch(`${cfg.apiBase}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new PayPalError("PayPal authentication failed", res.status);
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new PayPalError("PayPal authentication failed", 502);
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 300) * 1000, key };
  return data.access_token;
}

async function paypalFetch<T>(
  cfg: PayPalConfig,
  path: string,
  init: { method: "GET" | "POST"; body?: unknown; requestId?: string }
): Promise<T> {
  const token = await getAccessToken(cfg);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  if (init.requestId) headers["PayPal-Request-Id"] = init.requestId;
  const res = await fetch(`${cfg.apiBase}${path}`, {
    method: init.method,
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const issue = (data as { details?: Array<{ issue?: string }> } | null)?.details?.[0]?.issue;
    throw new PayPalError(`PayPal request failed (${res.status})`, res.status, issue);
  }
  return data as T;
}

export interface PayPalMoney {
  currency_code: string;
  value: string;
}

export interface PayPalCapture {
  id: string;
  status: string;
  amount?: PayPalMoney;
}

export interface PayPalOrder {
  id: string;
  status: string;
  links?: Array<{ href: string; rel: string }>;
  payer?: { email_address?: string };
  purchase_units?: Array<{
    custom_id?: string;
    reference_id?: string;
    amount?: PayPalMoney;
    payments?: { captures?: PayPalCapture[] };
  }>;
}

export async function createPayPalOrder(
  cfg: PayPalConfig,
  offer: PaidOffer,
  urls: { returnUrl: string; cancelUrl: string },
  requestId: string
): Promise<{ id: string; approveUrl: string }> {
  const amount = { currency_code: "USD", value: offer.priceUsd };
  const order = await paypalFetch<PayPalOrder>(cfg, "/v2/checkout/orders", {
    method: "POST",
    requestId,
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: offer.key,
          custom_id: offer.key,
          description: offer.paypalDescription.slice(0, 127),
          amount: { ...amount, breakdown: { item_total: amount } },
          items: [
            {
              name: offer.title.en.slice(0, 127),
              description: offer.paypalDescription.slice(0, 127),
              quantity: "1",
              unit_amount: amount,
              category: "DIGITAL_GOODS",
            },
          ],
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: "CyberAbeer",
            shipping_preference: "NO_SHIPPING",
            user_action: "PAY_NOW",
            return_url: urls.returnUrl,
            cancel_url: urls.cancelUrl,
          },
        },
      },
    },
  });
  const approveUrl = order.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
  if (!order.id || !approveUrl) throw new PayPalError("PayPal did not return an approval link", 502);
  return { id: order.id, approveUrl };
}

export function getPayPalOrder(cfg: PayPalConfig, orderId: string): Promise<PayPalOrder> {
  return paypalFetch<PayPalOrder>(cfg, `/v2/checkout/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
}

export function capturePayPalOrder(cfg: PayPalConfig, orderId: string): Promise<PayPalOrder> {
  return paypalFetch<PayPalOrder>(cfg, `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    body: {},
    // Same id on a retry, so a double click never captures twice.
    requestId: `capture-${orderId}`,
  });
}

/** PayPal order ids are short upper-case alphanumerics, e.g. 5O190127TN364715T. */
export function isPayPalOrderId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z0-9]{10,30}$/.test(value);
}

/* ------------------------------------------------------------------ */
/* Webhooks (refunds and disputes)                                     */
/* ------------------------------------------------------------------ */

/**
 * The webhook is a THIRD switch on top of the checkout ones: it stays
 * off (503) until PAYPAL_WEBHOOK_ID is set to the id PayPal shows for
 * the webhook under developer.paypal.com > Apps & Credentials > (app)
 * > Webhooks. Without that id PayPal's signature check cannot run.
 */
export function getPayPalWebhookId(): string | null {
  const id = process.env.PAYPAL_WEBHOOK_ID?.trim();
  return id && /^[A-Z0-9]{8,40}$/.test(id) ? id : null;
}

/** The 5 headers PayPal signs every webhook delivery with. */
export const PAYPAL_SIGNATURE_HEADERS = [
  "paypal-auth-algo",
  "paypal-cert-url",
  "paypal-transmission-id",
  "paypal-transmission-sig",
  "paypal-transmission-time",
] as const;

/**
 * Asks PayPal whether a delivery really came from PayPal for OUR
 * webhook id (POST /v1/notifications/verify-webhook-signature).
 * Returns true only for verification_status "SUCCESS".
 */
export async function verifyPayPalWebhookSignature(
  cfg: PayPalConfig,
  webhookId: string,
  headers: Headers,
  event: unknown
): Promise<boolean> {
  const h = Object.fromEntries(PAYPAL_SIGNATURE_HEADERS.map((name) => [name, headers.get(name) ?? ""]));
  const result = await paypalFetch<{ verification_status?: string }>(
    cfg,
    "/v1/notifications/verify-webhook-signature",
    {
      method: "POST",
      body: {
        auth_algo: h["paypal-auth-algo"],
        cert_url: h["paypal-cert-url"],
        transmission_id: h["paypal-transmission-id"],
        transmission_sig: h["paypal-transmission-sig"],
        transmission_time: h["paypal-transmission-time"],
        webhook_id: webhookId,
        webhook_event: event,
      },
    }
  );
  return result?.verification_status === "SUCCESS";
}

/* ------------------------------------------------------------------ */
/* Subscriptions (Labs Premium, Billing Subscriptions API v1)          */
/* ------------------------------------------------------------------ */

export interface PayPalSubscription {
  id: string;
  plan_id?: string;
  status?: string; // APPROVAL_PENDING | APPROVED | ACTIVE | SUSPENDED | CANCELLED | EXPIRED
  custom_id?: string;
  start_time?: string;
  status_update_time?: string;
  subscriber?: { email_address?: string };
  billing_info?: {
    next_billing_time?: string;
    last_payment?: { amount?: PayPalMoney; time?: string };
    failed_payments_count?: number;
  };
  links?: Array<{ href: string; rel: string }>;
}

/**
 * Starts a subscription for a PayPal billing plan and returns PayPal's
 * approval link. The plan id (and so the price) comes from server
 * variables only; customId ties it to the signed-in account.
 */
export async function createPayPalSubscription(
  cfg: PayPalConfig,
  planId: string,
  customId: string,
  locale: "en" | "ar",
  urls: { returnUrl: string; cancelUrl: string },
  requestId: string
): Promise<{ id: string; approveUrl: string }> {
  const sub = await paypalFetch<PayPalSubscription>(cfg, "/v1/billing/subscriptions", {
    method: "POST",
    requestId,
    body: {
      plan_id: planId,
      custom_id: customId,
      application_context: {
        brand_name: "CyberAbeer",
        locale: locale === "ar" ? "ar-EG" : "en-US",
        shipping_preference: "NO_SHIPPING",
        user_action: "SUBSCRIBE_NOW",
        return_url: urls.returnUrl,
        cancel_url: urls.cancelUrl,
      },
    },
  });
  const approveUrl = sub.links?.find((l) => l.rel === "approve")?.href;
  if (!sub.id || !approveUrl) throw new PayPalError("PayPal did not return an approval link", 502);
  return { id: sub.id, approveUrl };
}

export function getPayPalSubscription(cfg: PayPalConfig, subscriptionId: string): Promise<PayPalSubscription> {
  return paypalFetch<PayPalSubscription>(
    cfg,
    `/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`,
    { method: "GET" }
  );
}
