/**
 * Labs Premium subscriptions (PayPal Subscriptions API, backlog task 11).
 *
 * Prices are the CEO-adopted list prices (5 Dec 2026) and match the
 * production `plans` rows labs_premium_monthly ($9) and
 * labs_premium_annual ($79). The PayPal side of each plan (a Billing
 * Plan created once in the PayPal dashboard or API) is referenced by id
 * from Vercel variables, so nothing here can be priced by the browser:
 *
 *   PAYPAL_PLAN_ID_MONTHLY   P-... for $9.00 USD every 1 month
 *   PAYPAL_PLAN_ID_ANNUAL    P-... for $79.00 USD every 1 year
 *
 * Subscriptions stay OFF (page shows "Opening soon", API answers 503)
 * unless checkout itself is on (lib/payments/paypal.ts) AND at least
 * one of these plan ids is set.
 */

import type { Bilingual } from "./offers";

export type SubscriptionPlanKey = "labs_premium_monthly" | "labs_premium_annual";

export interface SubscriptionPlan {
  key: SubscriptionPlanKey;
  /** USD, two decimals, exactly what the PayPal billing plan must charge. */
  priceUsd: string;
  /** Reference only (1 USD = 0.3095 KWD, Wise, 5 Dec 2026). */
  priceKwd: string;
  interval: "month" | "year";
  envVar: "PAYPAL_PLAN_ID_MONTHLY" | "PAYPAL_PLAN_ID_ANNUAL";
  name: Bilingual;
  per: Bilingual;
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlanKey, SubscriptionPlan> = {
  labs_premium_monthly: {
    key: "labs_premium_monthly",
    priceUsd: "9.00",
    priceKwd: "2.800",
    interval: "month",
    envVar: "PAYPAL_PLAN_ID_MONTHLY",
    name: { en: "Monthly", ar: "شهري" },
    per: { en: "/ month", ar: "شهريًا" },
  },
  labs_premium_annual: {
    key: "labs_premium_annual",
    priceUsd: "79.00",
    priceKwd: "24.500",
    interval: "year",
    envVar: "PAYPAL_PLAN_ID_ANNUAL",
    name: { en: "Yearly", ar: "سنوي" },
    per: { en: "/ year", ar: "سنويًا" },
  },
};

export const SUBSCRIPTION_PLAN_KEYS = Object.keys(SUBSCRIPTION_PLANS) as SubscriptionPlanKey[];

/** The entitlement a Labs Premium subscription grants (row exists in production, 006). */
export const LABS_PREMIUM_ENTITLEMENT = "labs_premium_content";

export function isSubscriptionPlanKey(value: unknown): value is SubscriptionPlanKey {
  return typeof value === "string" && (SUBSCRIPTION_PLAN_KEYS as string[]).includes(value);
}

/** PayPal billing plan ids look like P-5ML4271244454362WXNWU5NQ. */
const PLAN_ID = /^P-[A-Z0-9]{10,40}$/;

/** The PayPal plan id configured for one of our plans, or null when not set (plan off). */
export function getPayPalPlanId(key: SubscriptionPlanKey): string | null {
  const id = process.env[SUBSCRIPTION_PLANS[key].envVar]?.trim();
  return id && PLAN_ID.test(id) ? id : null;
}

/** Reverse lookup: which of our plans a PayPal plan id belongs to (null = not ours). */
export function planKeyForPayPalPlanId(planId: unknown): SubscriptionPlanKey | null {
  if (typeof planId !== "string") return null;
  return SUBSCRIPTION_PLAN_KEYS.find((k) => getPayPalPlanId(k) === planId) ?? null;
}

/** PayPal subscription ids look like I-BW452GLLEP1G. */
export function isPayPalSubscriptionId(value: unknown): value is string {
  return typeof value === "string" && /^I-[A-Z0-9]{8,30}$/.test(value);
}

/**
 * custom_id we attach to each PayPal subscription: "lp1:<user uuid>".
 * It ties the subscription to the signed-in account that started it;
 * the confirm step and the webhook refuse anything else.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function encodeSubscriberRef(userId: string): string {
  return `lp1:${userId}`;
}

export function decodeSubscriberRef(customId: unknown): string | null {
  if (typeof customId !== "string" || !customId.startsWith("lp1:")) return null;
  const id = customId.slice(4).toLowerCase();
  return UUID.test(id) ? id : null;
}
