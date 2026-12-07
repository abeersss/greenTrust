import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { notifyOwner } from "@/lib/email/notify-owner";
import type { PaidOffer } from "./offers";
import type { PayPalMode } from "./paypal";

/**
 * Saves a completed LIVE PayPal payment into the existing commerce
 * tables (006_schema_commerce_security.sql): orders, order_items,
 * payments, paypal_transactions, and alerts the owner inbox.
 *
 * Sandbox payments are NOT saved: Vercel previews share the production
 * database, and test money must never appear as real orders.
 *
 * Best-effort: the money is already captured when this runs, so a
 * database problem is logged, never shown to the buyer as a failure.
 * paypal_transactions.paypal_capture_id is unique, so a repeated
 * capture call cannot record the same payment twice.
 */
export async function recordCompletedPayment(input: {
  mode: PayPalMode;
  offer: PaidOffer;
  paypalOrderId: string;
  captureId: string;
  amountUsd: string;
  payerEmail: string | null;
}): Promise<void> {
  if (input.mode !== "live") return;

  try {
    const db = createSupabaseServiceRoleClient();

    const { data: existing } = await db
      .from("paypal_transactions")
      .select("id")
      .eq("paypal_capture_id", input.captureId)
      .maybeSingle();
    if (existing) return;

    const amount = Number(input.amountUsd);
    const { data: order, error: orderError } = await db
      .from("orders")
      .insert({
        order_number: `PP-${input.paypalOrderId}`,
        status: "paid",
        subtotal: amount,
        total: amount,
        currency: "USD",
        method: "paypal",
      })
      .select("id")
      .single();
    if (orderError || !order) throw orderError ?? new Error("order insert returned nothing");

    const { error: itemError } = await db.from("order_items").insert({
      order_id: order.id,
      description: `${input.offer.title.en} (${input.offer.key})`,
      quantity: 1,
      unit_price: amount,
      total_price: amount,
    });
    if (itemError) throw itemError;

    const { data: payment, error: paymentError } = await db
      .from("payments")
      .insert({
        order_id: order.id,
        provider: "paypal",
        amount,
        currency: "USD",
        status: "completed",
        processed_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (paymentError || !payment) throw paymentError ?? new Error("payment insert returned nothing");

    const { error: txError } = await db.from("paypal_transactions").insert({
      payment_id: payment.id,
      paypal_order_id: input.paypalOrderId,
      paypal_capture_id: input.captureId,
      payer_email: input.payerEmail,
      verified: true,
      raw_payload: { offer: input.offer.key, amount: input.amountUsd, currency: "USD" },
    });
    if (txError) throw txError;
  } catch (err) {
    console.error("[checkout] payment captured but not saved", input.paypalOrderId, err);
  }

  await notifyOwner({
    kind: `PayPal payment received: ${input.offer.title.en}`,
    replyTo: input.payerEmail ?? undefined,
    fields: [
      ["Offer", input.offer.title.en],
      ["Amount", `USD ${input.amountUsd}`],
      ["PayPal order", input.paypalOrderId],
      ["PayPal capture", input.captureId],
      ["Payer email", input.payerEmail],
      ["Next step", "Reply to the buyer to schedule the work. Check the payment in your PayPal account."],
    ],
  });
}
