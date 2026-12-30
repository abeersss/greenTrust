import "server-only";
import type { AppLocale } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site";
import { renderBrandedEmail } from "@/lib/email/brand-layout";

/**
 * Newsletter subscription confirmation (redesigned 30 Dec 2026, Dr. Abeer:
 * it must look like the CyberAbeer newsletters, not a plain text note).
 * Same branded layout as founder campaigns (lib/email/brand-layout.ts):
 * wordmark, teal bar, heading, what to expect, one button to the labs,
 * signed "CyberAbeer Team" (Dr. Abeer, 30 Dec) and an unsubscribe link.
 * Subjects are unchanged from the previous version. No em dashes.
 */
type Bi = { en: string; ar: string };

interface SegmentCopy {
  subject: Bi;
  heading: Bi;
  intro: Bi;
  expect: [Bi, Bi, Bi];
}

const NO_SPAM: Bi = {
  en: "No spam. You can unsubscribe in one click at any time.",
  ar: "بلا رسائل مزعجة، ويمكنك إلغاء الاشتراك بنقرة واحدة في أي وقت.",
};

const COPY: Record<"cyber_intelligence_brief" | "default", SegmentCopy> = {
  cyber_intelligence_brief: {
    subject: {
      en: "You're subscribed to the CyberAbeer Cyber Brief",
      ar: "تم تأكيد اشتراكك في نشرة CyberAbeer الاستخبارية",
    },
    heading: { en: "Welcome to the CyberAbeer Cyber Brief", ar: "أهلاً بك في نشرة CyberAbeer الاستخبارية" },
    intro: {
      en: "Thank you for subscribing. The Cyber Brief reaches you only when a development is worth flagging.",
      ar: "شكراً لاشتراكك. تصلك النشرة الاستخبارية فقط عندما يظهر تطور يستحق الانتباه.",
    },
    expect: [
      { en: "Notable vulnerabilities and AI security developments", ar: "أبرز الثغرات الأمنية وتطورات أمن الذكاء الاصطناعي" },
      { en: "GRC and post-quantum readiness, explained for decision makers", ar: "الحوكمة والمخاطر والامتثال والجاهزية لما بعد الحوسبة الكمية، بلغة صنّاع القرار" },
      NO_SPAM,
    ],
  },
  default: {
    subject: { en: "You're subscribed to CyberAbeer updates", ar: "تم تأكيد اشتراكك في تحديثات CyberAbeer" },
    heading: { en: "Welcome to CyberAbeer updates", ar: "أهلاً بك في تحديثات CyberAbeer" },
    intro: {
      en: "Thank you for subscribing. You will hear from us when there is something worth sharing.",
      ar: "شكراً لاشتراكك. سنراسلك عندما يكون لدينا ما يستحق المشاركة.",
    },
    expect: [
      { en: "Practical notes on AI governance, cybersecurity and GRC", ar: "ملاحظات عملية في حوكمة الذكاء الاصطناعي والأمن السيبراني والحوكمة والمخاطر والامتثال" },
      { en: "New free labs, tools and courses on cyberabeer.com", ar: "مختبرات وأدوات ودورات مجانية جديدة على cyberabeer.com" },
      NO_SPAM,
    ],
  },
};

const T = {
  expectTitle: { en: "What to expect", ar: "ماذا ستتلقى" },
  cta: { en: "Explore CyberAbeer Labs", ar: "استكشف مختبرات CyberAbeer" },
  ctaNote: { en: "Free with a CyberAbeer account.", ar: "مجانية بحساب CyberAbeer." },
  why: {
    en: "You are receiving this because you subscribed at cyberabeer.com. This is an automatic confirmation, no need to reply.",
    ar: "تصلك هذه الرسالة لأنك اشتركت عبر cyberabeer.com. هذه رسالة تأكيد تلقائية ولا داعي للرد عليها.",
  },
  unsubscribe: { en: "Unsubscribe", ar: "إلغاء الاشتراك" },
} as const;

export function newsletterConfirmationEmail(
  locale: AppLocale,
  segment: string,
  unsubscribeUrl: string | null,
): { subject: string; html: string } {
  const c = segment === "cyber_intelligence_brief" ? COPY.cyber_intelligence_brief : COPY.default;
  const l = locale;
  const items = c.expect
    .map(
      (item) =>
        `<tr><td style="width:22px; vertical-align:top; padding:4px 0; color:#c9a227; font-weight:700;">&#10003;</td><td style="padding:4px 0; font-size:15px; line-height:1.55; color:#1a2027;">${item[l]}</td></tr>`,
    )
    .join("");
  const labsUrl = `${siteUrl}/${l}/labs`;

  const bodyHtml = `
          <p style="margin:0 0 20px 0;">${c.intro[l]}</p>
          <p style="margin:0 0 8px 0; font-size:13px; font-weight:700; color:#0f4c5c;">${T.expectTitle[l]}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px 0;">${items}</table>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 6px 0;"><tr><td style="border-radius:8px; background-color:#0f4c5c;">
            <a href="${labsUrl}" style="display:inline-block; padding:12px 22px; font-size:15px; font-weight:700; color:#ffffff; text-decoration:none; border-radius:8px;">${T.cta[l]}</a>
          </td></tr></table>
          <p style="margin:0; font-size:13px; color:#71808f;">${T.ctaNote[l]}</p>`;

  const unsubscribeLink = unsubscribeUrl
    ? ` <a href="${unsubscribeUrl}" style="color:#0f4c5c; text-decoration:underline;">${T.unsubscribe[l]}</a>`
    : "";
  const footerHtml = `<p style="margin:0; font-size:12px; line-height:1.6; color:#71808f;">${T.why[l]}${unsubscribeLink}</p>`;

  return {
    subject: c.subject[l],
    html: renderBrandedEmail({ locale: l, heading: c.heading[l], bodyHtml, footerHtml, signature: "team" }),
  };
}
