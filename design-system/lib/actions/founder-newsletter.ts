"use server";

import { revalidatePath } from "next/cache";
import { requireFounder } from "@/lib/auth/founder";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";
import { sanitizeEmailHtml } from "@/lib/email/sanitize-html";
import { buildUnsubscribeLinks } from "@/lib/email/unsubscribe-token";
import type { AppLocale } from "@/lib/i18n/config";
import { actionError, actionSuccess, type ActionResult } from "./types";

const ALLOWED_SEGMENTS = [
  "all",
  "enterprise_ai_governance",
  "quantum",
  "students",
  "certification",
  "cyber_intelligence_brief",
] as const;
type CampaignSegment = (typeof ALLOWED_SEGMENTS)[number];

/** Resend's default API limit is 2 requests/second; stay under it. */
const SEND_SPACING_MS = 550;
const UNSUBSCRIBE_PLACEHOLDER = "%%CYBERABEER_UNSUBSCRIBE_URL%%";

export interface SendCampaignResult {
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  /** true if at least one send failed specifically because RESEND_API_KEY isn't set -- the UI shows a distinct warning for this rather than a generic failure count. */
  notConfigured: boolean;
}

interface RecipientRow {
  contact_id: string;
  contacts: { email: string } | null;
}

interface Recipient {
  contactId: string;
  email: string;
}

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function loadRecipients(supabase: ServerClient, segment: string): Promise<Recipient[]> {
  let query = supabase
    .from("newsletter_subscribers")
    .select("contact_id, contacts ( email )")
    .eq("status", "subscribed");
  if (segment !== "all") {
    query = query.eq("segment", segment);
  }
  const { data, error } = await query;
  if (error) throw error;

  const seen = new Set<string>();
  const recipients: Recipient[] = [];
  for (const row of (data ?? []) as unknown as RecipientRow[]) {
    const email = row.contacts?.email?.trim();
    if (email && !seen.has(email.toLowerCase())) {
      seen.add(email.toLowerCase());
      recipients.push({ contactId: row.contact_id, email });
    }
  }
  return recipients;
}

/** A campaign is laid out right-to-left when its subject is written in Arabic. */
function campaignLocale(subject: string, fallback: AppLocale): AppLocale {
  if (/[؀-ۿ]/.test(subject)) return "ar";
  if (/[A-Za-z]/.test(subject)) return "en";
  return fallback;
}

function unsubscribeHeaders(oneClickUrl: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${oneClickUrl}>, <mailto:info@cyberabeer.com?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends one campaign to every recipient: each email gets its own signed
 * unsubscribe link (footer) and List-Unsubscribe / List-Unsubscribe-Post
 * headers, so Gmail and Apple Mail show their native "Unsubscribe"
 * button. Links and images in the body are sent untouched by any
 * redirect service (the reason newsletters moved off the Gmail connector).
 */
async function deliver(
  recipients: Recipient[],
  subject: string,
  wrappedHtml: string,
  locale: AppLocale
): Promise<Omit<SendCampaignResult, "recipientCount">> {
  let sentCount = 0;
  let failedCount = 0;
  let notConfigured = false;

  for (const [index, recipient] of recipients.entries()) {
    if (index > 0) await sleep(SEND_SPACING_MS);
    const links = buildUnsubscribeLinks(recipient.contactId, locale);
    const html = wrappedHtml.replace(
      UNSUBSCRIBE_PLACEHOLDER,
      links ? links.pageUrl : "mailto:info@cyberabeer.com?subject=unsubscribe"
    );
    const result = await sendEmail({
      to: recipient.email,
      subject,
      html,
      headers: links ? unsubscribeHeaders(links.oneClickUrl) : undefined,
    });
    if (result.sent) {
      sentCount += 1;
    } else {
      failedCount += 1;
      if (result.reason === "not_configured") notConfigured = true;
    }
  }
  return { sentCount, failedCount, notConfigured };
}

/**
 * Founder Newsletter send (CyberAbeer Platform Phase II, Batch 2).
 * Composes and sends a one-off plain-text campaign to real
 * newsletter_subscribers rows (migration 002/024) via the existing Resend
 * module (lib/email/send.ts). No cron, no queue: the founder clicks Send
 * and this loops the current subscriber list within the request.
 */
export async function sendNewsletterCampaign(
  locale: AppLocale,
  formData: FormData
): Promise<ActionResult<SendCampaignResult>> {
  const { userId } = await requireFounder(locale);

  const segment = String(formData.get("segment") ?? "");
  const subject = String(formData.get("subject") ?? "").trim();
  const bodyText = String(formData.get("body") ?? "").trim();

  if (!ALLOWED_SEGMENTS.includes(segment as CampaignSegment)) {
    return actionError("Choose a valid audience.");
  }
  if (!subject) {
    return actionError("Subject is required.");
  }
  if (!bodyText) {
    return actionError("Message body is required.");
  }

  const bodyHtml = bodyText
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 16px 0;">${escapeHtml(para).replace(/\n/g, "<br />")}</p>`)
    .join("\n");

  try {
    const supabase = await createSupabaseServerClient();
    const recipients = await loadRecipients(supabase, segment);

    if (recipients.length === 0) {
      return actionError("No active subscribers in this segment yet.");
    }

    const { data: campaign, error: insertError } = await supabase
      .from("newsletter_campaigns")
      .insert({
        created_by: userId,
        segment,
        subject,
        body_html: bodyHtml,
        status: "sending",
        recipient_count: recipients.length,
      })
      .select("id")
      .single();
    if (insertError) throw insertError;

    const mailLocale = campaignLocale(subject, locale);
    const result = await deliver(recipients, subject, wrapCampaignHtml(bodyHtml, subject, mailLocale), mailLocale);

    await supabase
      .from("newsletter_campaigns")
      .update({
        status: result.sentCount > 0 ? "sent" : "failed",
        sent_count: result.sentCount,
        failed_count: result.failedCount,
        sent_at: new Date().toISOString(),
      })
      .eq("id", campaign.id as string);

    revalidatePath(`/${locale}/founder/newsletter`);

    return actionSuccess({ recipientCount: recipients.length, ...result });
  } catch (err) {
    console.error("sendNewsletterCampaign failed", err);
    return actionError("Could not send the campaign. Please try again.");
  }
}

interface DraftRow {
  id: string;
  segment: string;
  subject: string;
  body_html: string;
  status: string;
}

async function loadDraft(supabase: ServerClient, campaignId: string): Promise<DraftRow | null> {
  const { data, error } = await supabase
    .from("newsletter_campaigns")
    .select("id, segment, subject, body_html, status")
    .eq("id", campaignId)
    .maybeSingle();
  if (error) throw error;
  return (data as DraftRow | null) ?? null;
}

/**
 * Sends a test copy of a draft to the signed-in founder's own address
 * only. The draft stays a draft. Used to check links, images and layout
 * in a real inbox before the real send.
 */
export async function sendDraftTest(locale: AppLocale, campaignId: string): Promise<ActionResult<{ to: string }>> {
  const { userId } = await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const to = user?.email;
    if (!to) return actionError("Your account has no email address.");

    const draft = await loadDraft(supabase, campaignId);
    if (!draft || draft.status !== "draft") return actionError("This draft no longer exists or was already sent.");

    const mailLocale = campaignLocale(draft.subject, locale);
    const html = wrapCampaignHtml(sanitizeEmailHtml(draft.body_html), draft.subject, mailLocale);
    const result = await deliver([{ contactId: userId, email: to }], `[TEST] ${draft.subject}`, html, mailLocale);
    if (result.notConfigured) return actionError("RESEND_API_KEY is not set, so no test email was sent.");
    if (result.sentCount !== 1) return actionError("The test email could not be sent. Please try again.");
    return actionSuccess({ to });
  } catch (err) {
    console.error("sendDraftTest failed", err);
    return actionError("The test email could not be sent. Please try again.");
  }
}

/**
 * Sends an agent-prepared draft campaign (status 'draft', full HTML body)
 * after the founder has previewed it. The row is claimed atomically
 * (draft -> sending) first, so a double click or two open tabs can never
 * send the same campaign twice.
 */
export async function sendDraftCampaign(
  locale: AppLocale,
  campaignId: string
): Promise<ActionResult<SendCampaignResult>> {
  await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const draft = await loadDraft(supabase, campaignId);
    if (!draft || draft.status !== "draft") return actionError("This draft no longer exists or was already sent.");
    if (!ALLOWED_SEGMENTS.includes(draft.segment as CampaignSegment)) return actionError("The draft has an invalid audience.");

    const recipients = await loadRecipients(supabase, draft.segment);
    if (recipients.length === 0) return actionError("No active subscribers in this segment yet.");

    const { data: claimed, error: claimError } = await supabase
      .from("newsletter_campaigns")
      .update({ status: "sending", recipient_count: recipients.length })
      .eq("id", campaignId)
      .eq("status", "draft")
      .select("id");
    if (claimError) throw claimError;
    if (!claimed || claimed.length !== 1) return actionError("This draft is already being sent.");

    const mailLocale = campaignLocale(draft.subject, locale);
    const html = wrapCampaignHtml(sanitizeEmailHtml(draft.body_html), draft.subject, mailLocale);
    const result = await deliver(recipients, draft.subject, html, mailLocale);

    await supabase
      .from("newsletter_campaigns")
      .update({
        status: result.sentCount > 0 ? "sent" : "failed",
        sent_count: result.sentCount,
        failed_count: result.failedCount,
        sent_at: new Date().toISOString(),
      })
      .eq("id", campaignId);

    revalidatePath(`/${locale}/founder/newsletter`);
    return actionSuccess({ recipientCount: recipients.length, ...result });
  } catch (err) {
    console.error("sendDraftCampaign failed", err);
    return actionError("Could not send the campaign. Please try again.");
  }
}

/** Removes a draft the founder doesn't want to send. Only rows still in 'draft' can be deleted. */
export async function deleteDraftCampaign(locale: AppLocale, campaignId: string): Promise<ActionResult> {
  await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("newsletter_campaigns").delete().eq("id", campaignId).eq("status", "draft");
    if (error) throw error;
    revalidatePath(`/${locale}/founder/newsletter`);
    return actionSuccess();
  } catch (err) {
    console.error("deleteDraftCampaign failed", err);
    return actionError("Could not delete the draft. Please try again.");
  }
}

/** Founder-only preview: the exact HTML a subscriber would receive (sanitized + branded wrapper). */
export async function previewDraftHtml(locale: AppLocale, campaignId: string): Promise<ActionResult<{ html: string }>> {
  await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const draft = await loadDraft(supabase, campaignId);
    if (!draft) return actionError("Draft not found.");
    const mailLocale = campaignLocale(draft.subject, locale);
    const html = wrapCampaignHtml(sanitizeEmailHtml(draft.body_html), draft.subject, mailLocale).replace(
      UNSUBSCRIBE_PLACEHOLDER,
      "#unsubscribe-preview"
    );
    return actionSuccess({ html });
  } catch (err) {
    console.error("previewDraftHtml failed", err);
    return actionError("Could not load the preview.");
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Branded HTML wrapper for outbound campaign emails -- CyberAbeer Batch 2
 * design pass. Uses the literal brand hex values from styles/tokens.css
 * (primary #0f4c5c/#0a323c, accent gold #c9a227) rather than CSS custom
 * properties, since email clients don't resolve var(). Table-based
 * layout for Outlook compatibility. The footer carries a per-recipient
 * unsubscribe link (placeholder replaced in deliver()).
 */
function wrapCampaignHtml(bodyHtml: string, subject: string, locale: AppLocale): string {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const align = isAr ? "right" : "left";
  const unsubscribeCopy = isAr
    ? "تصلك هذه الرسالة لأنك مشترك في نشرة CyberAbeer عبر cyberabeer.com."
    : "You're receiving this because you subscribed to CyberAbeer updates at cyberabeer.com.";
  const unsubscribeLabel = isAr ? "إلغاء الاشتراك" : "Unsubscribe";
  const signatureName = isAr ? "د. عبير الشمري" : "Dr. Abeer Alshammari";
  const signatureTitle = isAr ? "المؤسِّسة، CyberAbeer" : "Founder, CyberAbeer";

  return `
<div dir="${dir}" style="background-color:#f7f8f9; padding:32px 16px; font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #dde1e6;">
    <tr><td style="height:4px; background-color:#0f4c5c;"></td></tr>
    <tr>
      <td style="padding:32px 40px 20px 40px; text-align:${align};">
        <span style="font-size:20px; font-weight:700; letter-spacing:-0.01em; color:#0a323c;">Cyber</span><span style="font-size:20px; font-weight:700; color:#c9a227;">Abeer</span>
      </td>
    </tr>
    <tr><td style="padding:0 40px;"><hr style="border:none; border-top:1px solid #dde1e6; margin:0;" /></td></tr>
    <tr>
      <td style="padding:28px 40px 8px 40px; text-align:${align};">
        <h1 style="margin:0 0 16px 0; font-size:20px; line-height:1.35; color:#1a2027; font-weight:700;">${escapeHtml(subject)}</h1>
        <div style="font-size:15px; line-height:1.65; color:#1a2027;">
          ${bodyHtml}
        </div>
        <p style="margin:24px 0 0 0; font-size:14px; color:#1a2027;">
          ${signatureName}<br />
          <span style="color:#71808f;">${signatureTitle}</span>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 40px; background-color:#f7f8f9; border-top:1px solid #dde1e6; text-align:${align};">
        <p style="margin:0; font-size:12px; line-height:1.6; color:#71808f;">${unsubscribeCopy} <a href="${UNSUBSCRIBE_PLACEHOLDER}" style="color:#0f4c5c; text-decoration:underline;">${unsubscribeLabel}</a></p>
      </td>
    </tr>
  </table>
</div>
`;
}
