import "server-only";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Shared CyberAbeer email layout (30 Dec 2026). The markup is the
 * founder newsletter campaign design (lib/actions/founder-newsletter.ts,
 * "Batch 2 design pass"): literal brand hex values from styles/tokens.css
 * (primary #0f4c5c / #0a323c, accent gold #c9a227), table layout for
 * Outlook, inline styles only, no remote images, dir per locale; Arabic
 * emails ask for Cairo (Google Fonts) with a Tahoma fallback.
 * Used by campaigns and by the newsletter subscription confirmation so a
 * new subscriber's first email looks like the newsletters they signed up for.
 */
export function escapeEmailText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export interface BrandedEmailInput {
  locale: AppLocale;
  /** Plain text heading (escaped here). */
  heading: string;
  /** Trusted HTML for the main body (inline styles only). */
  bodyHtml: string;
  /** Trusted HTML for the grey footer band. */
  footerHtml: string;
  /** "founder" (default, campaigns) = Dr. Abeer; "team" = CyberAbeer Team. */
  signature?: "founder" | "team";
}

export function renderBrandedEmail({ locale, heading, bodyHtml, footerHtml, signature = "founder" }: BrandedEmailInput): string {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const align = isAr ? "right" : "left";
  const team = signature === "team";
  const signatureName = team ? (isAr ? "فريق CyberAbeer" : "CyberAbeer Team") : isAr ? "د. عبير الشمري" : "Dr. Abeer Alshammari";
  const signatureTitle = team ? "cyberabeer.com" : isAr ? "المؤسِّسة، CyberAbeer" : "Founder, CyberAbeer";
  // Arabic emails in Cairo (CEO decision 25 Dec: Cairo for all Arabic text).
  // Clients that load web fonts (Apple Mail, iOS Mail, Outlook for Mac,
  // Samsung Mail) get Cairo from Google Fonts; Gmail and Outlook for
  // Windows ignore it and fall back to Tahoma, a clean Arabic system font.
  const fontStack = isAr
    ? "'Cairo',Tahoma,'Segoe UI',Arial,sans-serif"
    : "-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  const fontImport = isAr
    ? `<style>@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap');</style>`
    : "";

  return `${fontImport}
<div dir="${dir}" style="background-color:#f7f8f9; padding:32px 16px; font-family:${fontStack};">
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
        <h1 style="margin:0 0 16px 0; font-size:20px; line-height:1.35; color:#1a2027; font-weight:700;">${escapeEmailText(heading)}</h1>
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
        ${footerHtml}
      </td>
    </tr>
  </table>
</div>
`;
}
