"use server";

import { newsletterSchema, type NewsletterInput } from "@/lib/validation/schemas";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { upsertContactByEmail } from "./contacts";
import { actionError, actionSuccess, type ActionResult } from "./types";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { sendEmail } from "@/lib/email/send";
import { notifyOwner } from "@/lib/email/notify-owner";
import { newsletterConfirmationEmail } from "@/lib/email/newsletter-confirmation";
import { buildUnsubscribeLinks } from "@/lib/email/unsubscribe-token";

/**
 * Fire-and-forget confirmation email sent right after a successful
 * subscribe, via the existing Resend module (lib/email/send.ts).
 * sendEmail() already no-ops (logs, doesn't throw) if RESEND_API_KEY
 * isn't configured, so this never blocks or fails the subscribe
 * action itself. 30 Dec 2026: branded design (newsletter-confirmation.ts)
 * with the subscriber's own unsubscribe link + List-Unsubscribe headers,
 * same as campaigns.
 */
async function sendSubscriptionConfirmation(
  email: string,
  locale: "en" | "ar",
  segment: string,
  contactId: string | null,
) {
  const links = contactId ? buildUnsubscribeLinks(contactId, locale) : null;
  const { subject, html } = newsletterConfirmationEmail(locale, segment, links?.pageUrl ?? null);
  await sendEmail({
    to: email,
    subject,
    html,
    headers: links
      ? {
          "List-Unsubscribe": `<${links.oneClickUrl}>, <mailto:info@cyberabeer.com?subject=unsubscribe>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        }
      : undefined,
  });
}

export async function subscribeToNewsletter(input: NewsletterInput): Promise<ActionResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) {
    return actionError("Invalid input", parsed.error.flatten().fieldErrors as Record<string, string[]>);
  }
  if (parsed.data.website) {
    // Honeypot tripped. Report success to the caller so a bot doesn't
    // learn the field is being checked, but write nothing.
    return actionSuccess();
  }

  const ip = await getClientIp();
  const rateLimit = await checkRateLimit(`newsletter:${ip}`);
  if (!rateLimit.success) {
    return actionError("Too many attempts. Please try again in a minute.");
  }

  try {
    const supabase = createSupabaseServiceRoleClient();
    const contactId = await upsertContactByEmail(supabase, {
      email: parsed.data.email,
      locale: parsed.data.locale,
    });

    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert(
        { contact_id: contactId, segment: parsed.data.segment, status: "subscribed" },
        { onConflict: "contact_id,segment" }
      );

    if (error) throw error;

    await sendSubscriptionConfirmation(parsed.data.email, parsed.data.locale, parsed.data.segment, contactId);
    await notifyOwner({
      kind: "New newsletter subscriber",
      replyTo: parsed.data.email,
      fields: [
        ["Email", parsed.data.email],
        ["List", parsed.data.segment],
        ["Language", parsed.data.locale],
      ],
    });

    return actionSuccess();
  } catch (err) {
    console.error("subscribeToNewsletter failed", err);
    return actionError("We could not process your subscription. Please try again.");
  }
}
