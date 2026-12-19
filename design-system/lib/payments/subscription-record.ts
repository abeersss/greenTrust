import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { notifyOwner } from "@/lib/email/notify-owner";
import type { PayPalMode, PayPalSubscription } from "./paypal";
import {
  decodeSubscriberRef,
  LABS_PREMIUM_ENTITLEMENT,
  planKeyForPayPalPlanId,
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanKey,
} from "./subscriptions";

/**
 * Applies the CURRENT state of a PayPal subscription (always re-read
 * from PayPal by the caller, never taken from the browser) to the
 * existing commerce tables from 006: subscriptions + user_entitlements.
 * No migration needed: plans labs_premium_monthly / labs_premium_annual
 * and entitlement labs_premium_content already exist in production.
 *
 * Sandbox: only logged ("[subscriptions] sandbox ..."), never saved,
 * never emailed. Vercel previews share the production database and
 * email sender, so test subscriptions must not create real access.
 *
 * Live, by PayPal status:
 *   ACTIVE    -> subscriptions.status 'active', entitlement with no end
 *   CANCELLED -> 'canceled' + cancel_at_period_end; access kept until the
 *                paid period ends (current_period_end), then it expires
 *   SUSPENDED -> 'past_due' (PayPal stopped after failed payments); access ends now
 *   EXPIRED   -> 'expired'; access ends now
 *   APPROVAL_PENDING / APPROVED -> nothing written yet (not paid)
 * Idempotent: the same status twice changes nothing and sends no second
 * email, so the return page and the webhook can both call this.
 */

export type SubscriptionResult =
  | "logged_sandbox"
  | "pending"
  | "not_ours"
  | "unchanged"
  | "saved";

type DbStatus = "active" | "past_due" | "canceled" | "expired";

export function mapPayPalStatus(status: string | undefined): DbStatus | "pending" | null {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "SUSPENDED":
      return "past_due";
    case "CANCELLED":
      return "canceled";
    case "EXPIRED":
      return "expired";
    case "APPROVAL_PENDING":
    case "APPROVED":
      return "pending";
    default:
      return null;
  }
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const t = Date.parse(value);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

export interface SubscriptionContext {
  planKey: SubscriptionPlanKey;
  userId: string;
  status: DbStatus | "pending";
}

/** Our plan + account for a PayPal subscription, or null if it is not a Labs Premium subscription we started. */
export function readSubscription(sub: PayPalSubscription): SubscriptionContext | null {
  const planKey = planKeyForPayPalPlanId(sub.plan_id);
  const userId = decodeSubscriberRef(sub.custom_id);
  const status = mapPayPalStatus(sub.status);
  if (!planKey || !userId || !status) return null;
  return { planKey, userId, status };
}

export async function applySubscriptionState(
  mode: PayPalMode,
  sub: PayPalSubscription,
  via: "return" | "webhook"
): Promise<SubscriptionResult> {
  const ctx = readSubscription(sub);
  if (!ctx) {
    console.info("[subscriptions] not a Labs Premium subscription of ours", mode, via, sub.id, sub.plan_id ?? "-", sub.status ?? "-");
    return "not_ours";
  }
  if (ctx.status === "pending") {
    console.info("[subscriptions] not active yet", mode, via, sub.id, sub.status);
    return "pending";
  }
  if (mode !== "live") {
    console.info(
      "[subscriptions] sandbox subscription verified, not saved, no email",
      via,
      sub.id,
      ctx.planKey,
      `paypal_status=${sub.status}`,
      `next_billing=${sub.billing_info?.next_billing_time ?? "-"}`
    );
    return "logged_sandbox";
  }

  const db = createSupabaseServiceRoleClient();
  const status = ctx.status;

  const { data: plan, error: planErr } = await db.from("plans").select("id").eq("key", ctx.planKey).maybeSingle();
  if (planErr) throw planErr;
  if (!plan) throw new Error(`plans row ${ctx.planKey} missing`);

  const { data: existing, error: exErr } = await db
    .from("subscriptions")
    .select("id, status, current_period_end")
    .eq("provider", "paypal")
    .eq("external_subscription_ref", sub.id)
    .maybeSingle();
  if (exErr) throw exErr;

  const nextBilling = isoOrNull(sub.billing_info?.next_billing_time);
  const periodEnd = status === "active" ? nextBilling ?? existing?.current_period_end ?? null : existing?.current_period_end ?? nextBilling;
  const statusChanged = !existing || existing.status !== status;

  const row = {
    user_id: ctx.userId,
    plan_id: plan.id,
    status,
    provider: "paypal",
    external_subscription_ref: sub.id,
    current_period_start: isoOrNull(sub.start_time),
    current_period_end: periodEnd,
    cancel_at_period_end: status === "canceled",
  };

  let subRowId: string;
  if (existing) {
    const { error } = await db.from("subscriptions").update(row).eq("id", existing.id);
    if (error) throw error;
    subRowId = existing.id;
  } else {
    const { data, error } = await db.from("subscriptions").insert(row).select("id").single();
    if (error || !data) throw error ?? new Error("subscription insert returned nothing");
    subRowId = data.id;
  }

  // Access: open-ended while active; until the paid period ends after a
  // cancellation; ends now when suspended or expired.
  const now = new Date().toISOString();
  const expiresAt =
    status === "active" ? null : status === "canceled" && periodEnd && periodEnd > now ? periodEnd : now;

  const { data: ent, error: entErr } = await db
    .from("entitlements")
    .select("id")
    .eq("key", LABS_PREMIUM_ENTITLEMENT)
    .maybeSingle();
  if (entErr) throw entErr;
  if (!ent) throw new Error(`entitlement ${LABS_PREMIUM_ENTITLEMENT} missing`);

  const { data: ue, error: ueErr } = await db
    .from("user_entitlements")
    .select("id")
    .eq("user_id", ctx.userId)
    .eq("entitlement_id", ent.id)
    .eq("source", "subscription")
    .eq("source_id", subRowId)
    .maybeSingle();
  if (ueErr) throw ueErr;
  if (ue) {
    const { error } = await db.from("user_entitlements").update({ expires_at: expiresAt }).eq("id", ue.id);
    if (error) throw error;
  } else {
    const { error } = await db.from("user_entitlements").insert({
      user_id: ctx.userId,
      entitlement_id: ent.id,
      source: "subscription",
      source_id: subRowId,
      expires_at: expiresAt,
    });
    if (error) throw error;
  }

  if (!statusChanged) {
    console.info("[subscriptions] live subscription unchanged", via, sub.id, status);
    return "unchanged";
  }

  const plan$ = SUBSCRIPTION_PLANS[ctx.planKey];
  const label: Record<DbStatus, string> = {
    active: existing ? "Labs Premium subscription active again" : "New Labs Premium subscriber",
    canceled: "Labs Premium subscription cancelled",
    past_due: "Labs Premium subscription suspended (payment failed)",
    expired: "Labs Premium subscription expired",
  };
  await notifyOwner({
    kind: label[status],
    replyTo: sub.subscriber?.email_address ?? undefined,
    fields: [
      ["Plan", `${ctx.planKey} (USD ${plan$.priceUsd} per ${plan$.interval})`],
      ["PayPal status", sub.status ?? null],
      ["Subscriber email", sub.subscriber?.email_address ?? null],
      ["Account id", ctx.userId],
      ["Paid until", periodEnd],
      ["Access", expiresAt ? `ends ${expiresAt}` : "open while the subscription is active"],
      ["PayPal subscription", sub.id],
      ["Seen via", via === "return" ? "return from PayPal" : "PayPal webhook"],
    ],
  });

  console.info("[subscriptions] live subscription saved", via, sub.id, status);
  return "saved";
}
