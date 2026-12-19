import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { notifyOwner } from "@/lib/email/notify-owner";
import type { PayPalMode, PayPalMoney } from "./paypal";

/**
 * PayPal webhook events we act on (refunds and disputes).
 *
 * The route verifies PayPal's signature BEFORE anything here runs.
 *
 * Sandbox events are only logged: Vercel previews share the production
 * database and email sender, so test refunds/disputes must never touch
 * real orders or the owner inbox (same rule as lib/payments/record.ts).
 *
 * Live events:
 *  - full refund / reversal -> payments.status and orders.status become
 *    'refunded' (columns and values already exist in 006; no migration)
 *  - partial refund        -> nothing changed, owner told the amount
 *  - dispute created/updated/resolved -> nothing changed, owner alerted
 *    with the deadline so she can answer it in PayPal's Resolution Center
 * paypal_transactions.webhook_event_id stores the last event handled for
 * that capture, so a PayPal retry of the same event does nothing twice.
 */

export const REFUND_EVENTS = ["PAYMENT.CAPTURE.REFUNDED", "PAYMENT.CAPTURE.REVERSED"] as const;
export const DISPUTE_EVENTS = [
  "CUSTOMER.DISPUTE.CREATED",
  "CUSTOMER.DISPUTE.UPDATED",
  "CUSTOMER.DISPUTE.RESOLVED",
] as const;

/**
 * Labs Premium subscription events (backlog task 11). The route does not
 * trust the event body for these: it takes only the subscription id,
 * re-reads the subscription from PayPal and applies its CURRENT state
 * (lib/payments/subscription-record.ts), so retries and out-of-order
 * deliveries are harmless. PAYMENT.SALE.COMPLETED = a renewal payment;
 * it moves "paid until" forward without an email.
 */
export const SUBSCRIPTION_EVENTS = [
  "BILLING.SUBSCRIPTION.ACTIVATED",
  "BILLING.SUBSCRIPTION.RE-ACTIVATED",
  "BILLING.SUBSCRIPTION.UPDATED",
  "BILLING.SUBSCRIPTION.CANCELLED",
  "BILLING.SUBSCRIPTION.SUSPENDED",
  "BILLING.SUBSCRIPTION.EXPIRED",
  "BILLING.SUBSCRIPTION.PAYMENT.FAILED",
  "PAYMENT.SALE.COMPLETED",
] as const;

/** The PayPal subscription id an event is about, or null (not a subscription event / not ours). */
export function subscriptionIdFromEvent(event: PayPalWebhookEvent): string | null {
  if (!(SUBSCRIPTION_EVENTS as readonly string[]).includes(event.event_type)) return null;
  const r = (event.resource ?? {}) as Record<string, unknown>;
  const id = event.event_type === "PAYMENT.SALE.COMPLETED" ? r.billing_agreement_id : r.id;
  return typeof id === "string" && /^I-[A-Z0-9]{8,30}$/.test(id) ? id : null;
}

export interface PayPalWebhookEvent {
  id: string;
  event_type: string;
  resource?: Record<string, unknown>;
}

export interface WebhookSummary {
  kind: "refund" | "dispute" | "ignored";
  eventId: string;
  eventType: string;
  captureId: string | null;
  amount: PayPalMoney | null;
  /** Refunds: total refunded so far on the capture (PayPal's own figure). */
  totalRefunded: PayPalMoney | null;
  disputeId: string | null;
  disputeReason: string | null;
  disputeStatus: string | null;
  responseDue: string | null;
}

/** PayPal event ids look like WH-2WR32451HC0233532-67976317FL4543714. */
export function isPayPalWebhookEvent(value: unknown): value is PayPalWebhookEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    /^WH-[A-Z0-9-]{8,80}$/.test(v.id) &&
    typeof v.event_type === "string" &&
    /^[A-Z_.-]{3,80}$/.test(v.event_type)
  );
}

function money(value: unknown): PayPalMoney | null {
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (typeof m.currency_code !== "string" || typeof m.value !== "string") return null;
  if (!/^[A-Z]{3}$/.test(m.currency_code) || !/^\d{1,9}(\.\d{1,2})?$/.test(m.value)) return null;
  return { currency_code: m.currency_code, value: m.value };
}

function str(value: unknown, max = 120): string | null {
  return typeof value === "string" && value.length > 0 ? value.slice(0, max) : null;
}

const CAPTURE_ID = /^[A-Z0-9]{10,30}$/;

/** Refund resources link to their capture: links[rel=up].href = .../v2/payments/captures/<id>. */
function captureIdFromLinks(resource: Record<string, unknown>): string | null {
  const links = Array.isArray(resource.links) ? resource.links : [];
  for (const link of links) {
    const l = link as Record<string, unknown>;
    if (l?.rel !== "up" || typeof l.href !== "string") continue;
    const m = /\/v2\/payments\/captures\/([A-Z0-9]{10,30})(?:[/?#]|$)/.exec(l.href);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function summarizeEvent(event: PayPalWebhookEvent): WebhookSummary {
  const r = (event.resource ?? {}) as Record<string, unknown>;
  const base: WebhookSummary = {
    kind: "ignored",
    eventId: event.id,
    eventType: event.event_type,
    captureId: null,
    amount: null,
    totalRefunded: null,
    disputeId: null,
    disputeReason: null,
    disputeStatus: null,
    responseDue: null,
  };

  if ((REFUND_EVENTS as readonly string[]).includes(event.event_type)) {
    // REFUNDED: resource = refund (links up to the capture).
    // REVERSED: resource = the capture itself in some payloads; accept both.
    const linked = captureIdFromLinks(r);
    const own = typeof r.id === "string" && CAPTURE_ID.test(r.id) ? r.id : null;
    const breakdown = (r.seller_payable_breakdown ?? {}) as Record<string, unknown>;
    return {
      ...base,
      kind: "refund",
      captureId: linked ?? (event.event_type === "PAYMENT.CAPTURE.REVERSED" ? own : null),
      amount: money(r.amount),
      totalRefunded: money(breakdown.total_refunded_amount),
    };
  }

  if ((DISPUTE_EVENTS as readonly string[]).includes(event.event_type)) {
    const txs = Array.isArray(r.disputed_transactions) ? r.disputed_transactions : [];
    const first = (txs[0] ?? {}) as Record<string, unknown>;
    const seller = typeof first.seller_transaction_id === "string" ? first.seller_transaction_id : null;
    return {
      ...base,
      kind: "dispute",
      captureId: seller && CAPTURE_ID.test(seller) ? seller : null,
      amount: money(r.dispute_amount),
      disputeId: str(r.dispute_id, 60),
      disputeReason: str(r.reason, 60),
      disputeStatus: str(r.status, 60),
      responseDue: str(r.seller_response_due_date, 40),
    };
  }

  return base;
}

export type HandleResult = "logged_sandbox" | "ignored" | "duplicate" | "saved" | "alerted";

/**
 * Acts on a VERIFIED event. Throws only on a database error, so the
 * route answers 500 and PayPal retries later.
 */
export async function handleVerifiedEvent(mode: PayPalMode, s: WebhookSummary): Promise<HandleResult> {
  if (s.kind === "ignored") {
    console.info("[paypal-webhook] ignored", mode, s.eventType, s.eventId);
    return "ignored";
  }

  if (mode !== "live") {
    console.info(
      "[paypal-webhook] sandbox event verified, not saved, no email",
      s.eventType,
      s.eventId,
      `capture=${s.captureId ?? "-"}`,
      s.amount ? `${s.amount.currency_code} ${s.amount.value}` : ""
    );
    return "logged_sandbox";
  }

  const db = createSupabaseServiceRoleClient();

  let tx: { id: string; payment_id: string; webhook_event_id: string | null } | null = null;
  if (s.captureId) {
    const { data, error } = await db
      .from("paypal_transactions")
      .select("id, payment_id, webhook_event_id")
      .eq("paypal_capture_id", s.captureId)
      .maybeSingle();
    if (error) throw error;
    tx = data;
  }

  if (tx?.webhook_event_id === s.eventId) {
    console.info("[paypal-webhook] duplicate delivery", s.eventType, s.eventId);
    return "duplicate";
  }

  let payment: { id: string; order_id: string; amount: number; status: string } | null = null;
  if (tx) {
    const { data, error } = await db
      .from("payments")
      .select("id, order_id, amount, status")
      .eq("id", tx.payment_id)
      .maybeSingle();
    if (error) throw error;
    payment = data;
  }

  let fullRefund = false;
  if (s.kind === "refund" && payment) {
    const refunded = Number((s.totalRefunded ?? s.amount)?.value ?? 0);
    fullRefund = refunded > 0 && refunded + 0.005 >= Number(payment.amount);
    if (fullRefund && payment.status !== "refunded") {
      const { error: pErr } = await db.from("payments").update({ status: "refunded" }).eq("id", payment.id);
      if (pErr) throw pErr;
      const { error: oErr } = await db.from("orders").update({ status: "refunded" }).eq("id", payment.order_id);
      if (oErr) throw oErr;
    }
  }

  if (tx) {
    const { error } = await db.from("paypal_transactions").update({ webhook_event_id: s.eventId }).eq("id", tx.id);
    if (error) throw error;
  }

  const amountText = s.amount ? `${s.amount.currency_code} ${s.amount.value}` : null;
  await notifyOwner({
    kind:
      s.kind === "refund"
        ? `PayPal ${s.eventType === "PAYMENT.CAPTURE.REVERSED" ? "reversal" : "refund"}${fullRefund ? " (full)" : ""}`
        : `PayPal dispute ${s.eventType.split(".").pop()?.toLowerCase() ?? ""}`.trim(),
    fields: [
      ["Event", s.eventType],
      ["Amount", amountText],
      ["Total refunded", s.totalRefunded ? `${s.totalRefunded.currency_code} ${s.totalRefunded.value}` : null],
      ["PayPal capture", s.captureId],
      ["Dispute", s.disputeId],
      ["Reason", s.disputeReason],
      ["Status", s.disputeStatus],
      ["Respond by", s.responseDue],
      [
        "On the website",
        !tx
          ? "No matching payment found (paid outside the website checkout?)."
          : s.kind === "refund"
            ? fullRefund
              ? "Order and payment marked refunded."
              : "Partial refund: order left as paid."
            : "Nothing changed. Answer the dispute in PayPal's Resolution Center.",
      ],
      ["PayPal event id", s.eventId],
    ],
  });

  console.info("[paypal-webhook] live event handled", s.eventType, s.eventId, tx ? "matched" : "unmatched");
  return tx ? "saved" : "alerted";
}
