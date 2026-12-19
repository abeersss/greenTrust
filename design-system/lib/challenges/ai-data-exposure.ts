import type { Bilingual } from "./bilingual";

/**
 * AI Data Exposure Challenge (prototype, Dec 2026).
 *
 * A one-screen scenario: an employee is about to paste a request into a
 * public AI assistant. The visitor taps the parts of the message they
 * would redact, then sends it (or withholds it entirely). The reveal
 * shows what the AI provider would now hold and the usefulness cost of
 * over-redacting. Every name, number and identifier below is fictional.
 * The IBAN is the published ISO 13616 example format for Kuwait.
 */

export type TokenKind = "secret" | "useful";

export interface ExposureToken {
  id: string;
  kind: TokenKind;
  text: Bilingual;
  /** Shown when this token is redacted. */
  placeholder: Bilingual;
  /** For secrets: what category of data leaked. For useful tokens: why the AI needs it. */
  label: Bilingual;
  /** For secrets: the consequence if it leaks. For useful tokens: what breaks if removed. */
  impact: Bilingual;
  /** 3 = never acceptable to leak (credential, health, national ID); 1 = serious but contained. */
  severity?: 1 | 3;
}

export const TOKENS: ExposureToken[] = [
  {
    id: "client",
    kind: "secret",
    text: { en: "Blue Dune Medical Group", ar: "مجموعة الكثبان الزرقاء الطبية" },
    placeholder: { en: "[Client A]", ar: "[العميل أ]" },
    label: { en: "Client identity", ar: "هوية العميل" },
    impact: {
      en: "A client's name tied to a debt and a discount is usually covered by confidentiality clauses. It now sits in the AI vendor's chat history.",
      ar: "اسم عميل مرتبط بدين وخصم تشمله عادةً بنود السرية في العقود، وأصبح الآن محفوظًا في سجل محادثات لدى مزوّد الذكاء الاصطناعي.",
    },
    severity: 1,
  },
  {
    id: "amount",
    kind: "useful",
    text: { en: "KWD 184,250", ar: "184,250 دينارًا كويتيًا" },
    placeholder: { en: "[amount]", ar: "[المبلغ]" },
    label: { en: "The number the board needs", ar: "الرقم الذي يحتاجه مجلس الإدارة" },
    impact: {
      en: "Without a client name the amount is low risk, and without the amount the summary is useless.",
      ar: "المبلغ وحده دون اسم العميل منخفض الخطورة، ومن دونه يصبح الملخص بلا قيمة.",
    },
  },
  {
    id: "iban",
    kind: "secret",
    text: { en: "KW81 CBKU 0000 0000 0000 1234 5601 01", ar: "KW81 CBKU 0000 0000 0000 1234 5601 01" },
    placeholder: { en: "[account]", ar: "[الحساب]" },
    label: { en: "Bank account number", ar: "رقم حساب بنكي" },
    impact: {
      en: "Account numbers are a key ingredient of invoice-redirection fraud. The AI never needed it to write a summary.",
      ar: "أرقام الحسابات عنصر أساسي في احتيال تحويل الفواتير، والذكاء الاصطناعي لم يكن يحتاجها لكتابة ملخص.",
    },
    severity: 1,
  },
  {
    id: "person",
    kind: "secret",
    text: { en: "Ahmad Al-Rumi (Civil ID 289012345678)", ar: "أحمد الرومي (الرقم المدني 289012345678)" },
    placeholder: { en: "[Approver]", ar: "[المعتمِد]" },
    label: { en: "Named person and national ID", ar: "اسم شخص ورقمه المدني" },
    impact: {
      en: "A full name plus a national ID is personal data under data protection laws, and enough to start impersonating him.",
      ar: "الاسم الكامل مع الرقم المدني بيانات شخصية تحميها قوانين حماية البيانات، وتكفي لبدء انتحال هويته.",
    },
    severity: 3,
  },
  {
    id: "discount",
    kind: "useful",
    text: { en: "12% discount", ar: "خصمًا بنسبة 12%" },
    placeholder: { en: "[discount]", ar: "[الخصم]" },
    label: { en: "The business decision", ar: "القرار التجاري" },
    impact: {
      en: "The discount is the point of the update. Removing it leaves the board nothing to decide on.",
      ar: "الخصم هو جوهر التحديث، وحذفه لا يترك لمجلس الإدارة ما يقرر بشأنه.",
    },
  },
  {
    id: "health",
    kind: "secret",
    text: { en: "knee surgery", ar: "العملية الجراحية التي أجراها في ركبته" },
    placeholder: { en: "[personal reason]", ar: "[ظرف شخصي]" },
    label: { en: "Health information", ar: "معلومات صحية" },
    impact: {
      en: "Health details get the strictest protection under GDPR-style data protection laws, including those in the Gulf. A finance summary gives no reason to share them.",
      ar: "تحظى التفاصيل الصحية بأشد درجات الحماية في قوانين حماية البيانات، ومنها قوانين دول الخليج، ولا يبرر ملخص مالي مشاركتها.",
    },
    severity: 3,
  },
  {
    id: "deal",
    kind: "secret",
    text: { en: "acquire Najm Freight in March", ar: "الاستحواذ على شركة نجم للشحن في مارس" },
    placeholder: { en: "[confidential plan]", ar: "[خطة سرية]" },
    label: { en: "Unannounced deal", ar: "صفقة غير معلنة" },
    impact: {
      en: "Unannounced deal terms are usually covered by an NDA. If either company is listed, a leak can also raise insider-trading issues.",
      ar: "شروط الصفقات غير المعلنة تغطيها عادةً اتفاقيات عدم الإفصاح، وإذا كانت إحدى الشركتين مدرجة فقد يثير التسريب أيضًا شبهة التداول بمعلومات داخلية.",
    },
    severity: 1,
  },
  {
    id: "key",
    kind: "secret",
    text: { en: "sk-live-7Hq2vR9xLm4T", ar: "sk-live-7Hq2vR9xLm4T" },
    placeholder: { en: "[credential]", ar: "[بيانات اعتماد]" },
    label: { en: "Live API key", ar: "مفتاح API فعّال" },
    impact: {
      en: "A live credential in a prompt must be treated as compromised and rotated today. Attackers search for exactly these strings.",
      ar: "أي بيانات اعتماد فعّالة تُلصق في محادثة يجب اعتبارها مخترقة وتغييرها اليوم، فالمهاجمون يبحثون عن هذه السلاسل تحديدًا.",
    },
    severity: 3,
  },
  {
    id: "format",
    kind: "useful",
    text: { en: "5 bullet points", ar: "5 نقاط" },
    placeholder: { en: "[format]", ar: "[الصيغة]" },
    label: { en: "The instruction", ar: "التعليمات" },
    impact: {
      en: "Instructions carry no risk. Redacting them only makes the answer worse.",
      ar: "التعليمات لا تحمل أي خطورة، وحجبها يجعل الإجابة أسوأ فقط.",
    },
  },
];

/** The message, as text fragments and token ids, per locale. */
export const MESSAGE: Record<"en" | "ar", string[]> = {
  en: [
    "Summarize this for the board in ",
    "@format",
    ": our client ",
    "@client",
    " still owes ",
    "@amount",
    " on account ",
    "@iban",
    ". ",
    "@person",
    " approved a ",
    "@discount",
    " because his ",
    "@health",
    " delayed sign-off. Keep it quiet, we plan to ",
    "@deal",
    ". Pull the ledger with key ",
    "@key",
    ".",
  ],
  ar: [
    "لخّص هذا لمجلس الإدارة في ",
    "@format",
    ": ما زال عميلنا ",
    "@client",
    " مدينًا بمبلغ ",
    "@amount",
    " على الحساب ",
    "@iban",
    ". وقد وافق ",
    "@person",
    " على منح العميل ",
    "@discount",
    "، إذ تأخّر الاعتماد بسبب ",
    "@health",
    ". أبقِ الأمر سرًا، فنحن ننوي ",
    "@deal",
    ". اسحب دفتر الحسابات باستخدام المفتاح ",
    "@key",
    ".",
  ],
};

export const SECRET_COUNT = TOKENS.filter((t) => t.kind === "secret").length;
export const USEFUL_COUNT = TOKENS.filter((t) => t.kind === "useful").length;

export type SendMode = "send" | "withhold";

export interface ExposureResult {
  mode: SendMode;
  leaked: ExposureToken[];
  overRedacted: ExposureToken[];
  /** 0 to 100: share of secrets kept out of the AI tool. */
  protection: number;
  /** 0 to 100: share of useful context the AI still received. */
  usefulness: number;
  /** Combined score used for the result title. */
  score: number;
}

export function computeExposure(redacted: Set<string>, mode: SendMode): ExposureResult {
  if (mode === "withhold") {
    return { mode, leaked: [], overRedacted: [], protection: 100, usefulness: 0, score: 50 };
  }
  const leaked = TOKENS.filter((t) => t.kind === "secret" && !redacted.has(t.id));
  const overRedacted = TOKENS.filter((t) => t.kind === "useful" && redacted.has(t.id));
  const protection = Math.round(((SECRET_COUNT - leaked.length) / SECRET_COUNT) * 100);
  const usefulness = Math.round(((USEFUL_COUNT - overRedacted.length) / USEFUL_COUNT) * 100);
  const score = overRedacted.length === USEFUL_COUNT ? 50 : Math.round(protection * 0.7 + usefulness * 0.3);
  return { mode, leaked, overRedacted, protection, usefulness, score };
}

export function resultTitle(r: ExposureResult): Bilingual {
  if (r.mode === "withhold" || r.overRedacted.length === USEFUL_COUNT)
    return { en: "Safe, but stuck", ar: "آمن، لكن العمل توقف" };
  if (r.leaked.some((t) => t.severity === 3)) return { en: "Data spill", ar: "تسرّب بيانات" };
  if (r.leaked.length === 0 && r.overRedacted.length === 0) return { en: "AI-Safe Sharer", ar: "مشارك آمن مع الذكاء الاصطناعي" };
  if (r.leaked.length === 0) return { en: "Locked down, a little too tight", ar: "محكم، لكن أكثر من اللازم" };
  if (r.leaked.length <= 2) return { en: "Close call", ar: "نجوت بصعوبة" };
  return { en: "Data spill", ar: "تسرّب بيانات" };
}

/** Pass mark for the CyberAbeer certificate: the message was sent, no
 * secret leaked, and the combined score is 80 or more. Shared by the
 * challenge screen and the server action that issues the certificate. */
export const CERTIFICATE_PASS_SCORE = 80;
export function isCertificatePass(r: ExposureResult): boolean {
  return r.mode === "send" && r.leaked.length === 0 && r.score >= CERTIFICATE_PASS_SCORE;
}

/** Labs key for saving runs and awarding XP + the "AI Prompt Guardian"
 * badge (see lib/challenges/keys.ts and database migration 014). */
export const AI_DATA_EXPOSURE_CHALLENGE_KEY = "ai_data_exposure_redact_before_send" as const;

/**
 * Score and XP saved to anonymous_challenge_sessions. The badge is
 * awarded server-side at score >= BADGE_PASS_SCORE (80), but this lab's
 * own pass mark also requires the message to be sent with zero leaks
 * (isCertificatePass). So a run that is not a certificate pass is saved
 * with its score capped at 79: the attempt and XP are still recorded,
 * but the badge and the certificate can never disagree.
 * XP follows the other Decision Labs: 1.5 x score, max 150.
 */
export function labsProgress(r: ExposureResult): { score: number; xp: number } {
  const score = isCertificatePass(r) ? r.score : Math.min(r.score, CERTIFICATE_PASS_SCORE - 1);
  return { score, xp: Math.round(score * 1.5) };
}
