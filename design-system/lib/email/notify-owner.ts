import "server-only";
import { sendEmail } from "./send";

/**
 * Owner alerts (Dec 2026). Every public form already saves to Supabase
 * and emails the visitor, but nothing told Dr. Abeer a submission had
 * arrived. This sends a short plain alert to the owner inbox
 * (OWNER_NOTIFICATION_EMAIL, default info@cyberabeer.com) with the
 * visitor's address as reply-to, so she can answer straight from email.
 *
 * Best-effort like the rest of lib/email: never throws, never turns a
 * saved submission into a reported error.
 */

const DEFAULT_OWNER_EMAIL = "info@cyberabeer.com";

function ownerEmail(): string {
  return process.env.OWNER_NOTIFICATION_EMAIL?.trim() || DEFAULT_OWNER_EMAIL;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface OwnerAlert {
  /** Short label, e.g. "New contact message". */
  kind: string;
  /** The visitor's email, used as reply-to. */
  replyTo?: string;
  /** Label/value rows shown in the alert. Empty values are skipped. */
  fields: Array<[string, string | number | null | undefined]>;
}

export async function notifyOwner(alert: OwnerAlert): Promise<void> {
  try {
    const rows = alert.fields
      .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
      .map(
        ([label, value]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#71808f;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
          `<td style="padding:6px 0;color:#1a2027;white-space:pre-wrap">${escapeHtml(String(value))}</td></tr>`
      )
      .join("");
    const who = alert.fields.find(([l]) => l === "Name")?.[1];
    const subject = `[CyberAbeer] ${alert.kind}${who ? `: ${String(who).slice(0, 60)}` : ""}`;
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;max-width:600px">
<p style="margin:0 0 12px 0;font-size:16px;font-weight:bold;color:#0a323c">${escapeHtml(alert.kind)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>
<p style="margin:16px 0 0 0;font-size:12px;color:#71808f">Sent automatically by cyberabeer.com. Reply to this email to answer the visitor directly.</p>
</div>`;
    await sendEmail({ to: ownerEmail(), subject, html, replyTo: alert.replyTo });
  } catch (err) {
    console.error("[email] notifyOwner failed", err);
  }
}
