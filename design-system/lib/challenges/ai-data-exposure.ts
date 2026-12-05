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
}

export const TOKENS: ExposureToken[] = [
  {
    id: "client",
    kind: "secret",
    text: { en: "Blue Dune Medical Group", ar: "مجموعة الكثبان الزرقاء الطبية" },
    placeholder: { en: "[Client A]", ar: "[العميل أ]" },
    label: { en: "Client identity", ar: "هوية العميل" },
    impact: {
      en: "A client's name tied to a debt and a discount is confidential under most contracts. It now sits in a third party's chat history.",
      ar: "اسم عميل مرتبط بدين وخصم معلومة سرية في معظم العقود، وأصبح الآن محفوظًا في سجل محادثات لدى طرف ثالث.",
    },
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
    text: { en: "knee surgery", ar: "عملية جراحية في ركبته" },
    placeholder: { en: "[personal reason]", ar: "[سبب شخصي]" },
    label: { en: "Health information", ar: "معلومات صحية" },
    impact: {
      en: "Health details are special-category data. Sharing them with an AI tool is rarely lawful and never necessary for a finance summary.",
      ar: "التفاصيل الصحية فئة خاصة من البيانات، ومشاركتها مع أداة ذكاء اصطناعي نادرًا ما تكون مشروعة ولا حاجة لها في ملخص مالي.",
    },
  },
  {
    id: "deal",
    kind: "secret",
    text: { en: "acquire Najm Freight in March", ar: "الاستحواذ على شركة نجم للشحن في مارس" },
    placeholder: { en: "[confidential plan]", ar: "[خطة سرية]" },
    label: { en: "Unannounced deal", ar: "صفقة غير معلنة" },
    impact: {
      en: "Material non-public information. If it leaks from a chat log or a shared link, it can become an insider-trading and contract problem.",
      ar: "معلومة جوهرية غير معلنة، وتسريبها من سجل محادثة أو رابط مشترك قد يتحول إلى قضية تداول بمعلومات داخلية وإخلال بالعقود.",
    },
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
    " على منحه ",
    "@discount",
    " لأن ",
    "@health",
    " أخّرت الاعتماد. أبقِ الأمر سرًا، فنحن ننوي ",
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
  const score = Math.round(protection * 0.7 + usefulness * 0.3);
  return { mode, leaked, overRedacted, protection, usefulness, score };
}

export function resultTitle(r: ExposureResult): Bilingual {
  if (r.mode === "withhold") return { en: "Safe, but stuck", ar: "آمن، لكن العمل توقف" };
  if (r.leaked.length === 0 && r.overRedacted.length === 0) return { en: "AI-Safe Sharer", ar: "مشارك آمن مع الذكاء الاصطناعي" };
  if (r.leaked.length === 0) return { en: "Locked down, a little too tight", ar: "محكم، لكن أكثر من اللازم" };
  if (r.leaked.length <= 2) return { en: "Close call", ar: "نجوت بصعوبة" };
  return { en: "Data spill", ar: "تسرّب بيانات" };
}
