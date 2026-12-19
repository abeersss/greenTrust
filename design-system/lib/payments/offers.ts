/**
 * Fixed-price offers that can be paid online (PayPal Checkout).
 *
 * Prices are the CEO-adopted list prices from Daniel's market study
 * (5 Dec 2026). The server reads the price from HERE when it creates a
 * PayPal order and checks the captured amount against it, so a visitor
 * can never change what they pay from the browser.
 *
 * KWD figures are for reference only (1 USD = 0.3095 KWD, Wise,
 * 5 Dec 2026); PayPal charges in USD.
 *
 * Large deals (GreenTrust annual, partners) stay on invoice and are not
 * listed here.
 */

export type Bilingual = { en: string; ar: string };

export type OfferKey = "ai-data-exposure-session" | "ai-governance-review" | "company-workshop" | "aegis-pilot";

export interface PaidOffer {
  key: OfferKey;
  /** USD, two decimals as a string, exactly as sent to PayPal. */
  priceUsd: string;
  /** Reference only, never charged. */
  priceKwd: string;
  title: Bilingual;
  /** One line for the PayPal item description (English, max 127 chars). */
  paypalDescription: string;
  who: Bilingual;
  inputs: Bilingual;
  deliverables: Bilingual;
  turnaround: Bilingual;
  /** Contact-form topic for visitors who prefer an invoice. */
  contactTopic: string;
}

export const PAID_OFFERS: Record<OfferKey, PaidOffer> = {
  "ai-data-exposure-session": {
    key: "ai-data-exposure-session",
    priceUsd: "750.00",
    priceKwd: "230",
    title: { en: "AI Data Exposure Working Session", ar: "جلسة عمل: تسرّب البيانات إلى الذكاء الاصطناعي" },
    paypalDescription: "AI Data Exposure Working Session (90 min online, up to 8 staff)",
    who: {
      en: "Operations, compliance or IT leads at 10 to 200 person companies whose staff already use ChatGPT, Copilot or similar.",
      ar: "مسؤولو العمليات أو الامتثال أو تقنية المعلومات في شركات من 10 إلى 200 موظف يستخدم موظفوها ChatGPT أو Copilot أو ما يشبههما.",
    },
    inputs: {
      en: "One real workflow that goes through AI today, the data you normally paste, and up to 8 staff.",
      ar: "سير عمل حقيقي واحد يمر عبر الذكاء الاصطناعي اليوم، والبيانات التي تلصقونها عادةً، وحتى 8 موظفين.",
    },
    deliverables: {
      en: "90 minutes online with Dr. Abeer Alshammari (CISSP, CISM): a map of what the workflow exposes, a rewritten safe prompt template, a one-page AI use rule, and the settings to change in your AI tool. One follow-up answer by email within 30 days.",
      ar: "90 دقيقة عبر الإنترنت مع د. عبير الشمري (CISSP وCISM): خريطة لما يكشفه سير العمل، وقالب طلب آمن مُعاد كتابته، وقاعدة استخدام للذكاء الاصطناعي في صفحة واحدة، والإعدادات الواجب تغييرها في أداتكم. وإجابة متابعة واحدة بالبريد خلال 30 يومًا.",
    },
    turnaround: {
      en: "Session within 10 business days of booking; written pack within 3 business days after.",
      ar: "الجلسة خلال 10 أيام عمل من الحجز، والحزمة المكتوبة خلال 3 أيام عمل بعدها.",
    },
    contactTopic: "AI Data Exposure Working Session",
  },
  "ai-governance-review": {
    key: "ai-governance-review",
    priceUsd: "2500.00",
    priceKwd: "775",
    title: { en: "AI Governance Readiness Review", ar: "مراجعة الجاهزية لحوكمة الذكاء الاصطناعي" },
    paypalDescription: "AI Governance Readiness Review (ISO/IEC 42001 and NIST AI RMF)",
    who: {
      en: "Companies preparing for ISO/IEC 42001, a client audit, or a board question about AI.",
      ar: "الشركات التي تستعد لمعيار ISO/IEC 42001 أو لتدقيق من عميل أو لسؤال من مجلس الإدارة عن الذكاء الاصطناعي.",
    },
    inputs: {
      en: "Your list of AI tools and use cases, current policies, and two 45-minute interviews (business and IT).",
      ar: "قائمة أدوات الذكاء الاصطناعي وحالات استخدامها، والسياسات الحالية، ومقابلتان مدة كل منهما 45 دقيقة (الأعمال وتقنية المعلومات).",
    },
    deliverables: {
      en: "Readiness assessment against ISO/IEC 42001 and the NIST AI RMF, a prioritised gap list, a 90-day roadmap and a 30-minute readout.",
      ar: "تقييم الجاهزية وفق ISO/IEC 42001 وإطار NIST لإدارة مخاطر الذكاء الاصطناعي، وقائمة فجوات مرتبة حسب الأولوية، وخارطة طريق لـ 90 يومًا، وعرض للنتائج مدته 30 دقيقة.",
    },
    turnaround: {
      en: "10 business days from receiving your inputs.",
      ar: "10 أيام عمل من استلام المدخلات.",
    },
    contactTopic: "AI Governance Readiness Review",
  },
  "company-workshop": {
    key: "company-workshop",
    priceUsd: "3000.00",
    priceKwd: "930",
    title: { en: "Private Company Workshop (half day)", ar: "ورشة عمل خاصة للشركات (نصف يوم)" },
    paypalDescription: "Private Company Workshop, half day, up to 25 people (English or Arabic)",
    who: {
      en: "HR, L&D or security teams that want practical awareness training in English or Arabic.",
      ar: "فرق الموارد البشرية أو التدريب أو الأمن التي تريد تدريب توعية عمليًا بالعربية أو الإنجليزية.",
    },
    inputs: {
      en: "Your audience profile (up to 25 people) and 2 or 3 real scenarios from your business.",
      ar: "وصف الفئة المستهدفة (حتى 25 شخصًا) وسيناريوهان أو ثلاثة من واقع أعمالكم.",
    },
    deliverables: {
      en: "A live run of the AI Data Exposure Challenge and two other Decision Labs adapted to your scenarios, a facilitated discussion, a one-page AI use rule and a summary of your group's results.",
      ar: "تشغيل مباشر لتحدي تسرّب البيانات إلى الذكاء الاصطناعي ومختبرَي قرار آخرين مكيّفين مع سيناريوهاتكم، ونقاش مُيسَّر، وقاعدة استخدام للذكاء الاصطناعي في صفحة واحدة، وملخص لنتائج المجموعة.",
    },
    turnaround: {
      en: "Scheduled within 3 weeks; summary within 5 business days.",
      ar: "تُجدول خلال 3 أسابيع، والملخص خلال 5 أيام عمل.",
    },
    contactTopic: "Private Company Workshop",
  },
  "aegis-pilot": {
    key: "aegis-pilot",
    priceUsd: "1500.00",
    priceKwd: "465",
    title: { en: "Aegis 30-day Pilot", ar: "تجربة Aegis لمدة 30 يومًا" },
    paypalDescription: "Aegis 30-day pilot (up to 5 AI systems), credited to an annual plan within 60 days",
    who: {
      en: "GRC or security teams (or a consultancy for one client) that want to govern their AI tools and agents with evidence.",
      ar: "فرق الحوكمة والمخاطر والامتثال أو الأمن (أو جهة استشارية لعميل واحد) التي تريد حوكمة أدوات ووكلاء الذكاء الاصطناعي بالأدلة.",
    },
    inputs: {
      en: "Up to 5 AI systems or agents, their owners, and your existing risk register format.",
      ar: "حتى 5 أنظمة أو وكلاء ذكاء اصطناعي، ومالكوها، وصيغة سجل المخاطر الحالي لديكم.",
    },
    deliverables: {
      en: "A configured Aegis workspace, risk entries for each system, a weekly 30-minute check-in and an end-of-pilot report. The full fee is credited to an annual plan signed within 60 days.",
      ar: "مساحة عمل Aegis مُعدّة، وإدخالات مخاطر لكل نظام، ومتابعة أسبوعية مدتها 30 دقيقة، وتقرير في نهاية التجربة. تُحتسب الرسوم كاملة من خطة سنوية تُوقَّع خلال 60 يومًا.",
    },
    turnaround: {
      en: "Workspace ready within 5 business days.",
      ar: "مساحة العمل جاهزة خلال 5 أيام عمل.",
    },
    contactTopic: "Aegis 30-day Pilot",
  },
};

export const PAID_OFFER_KEYS = Object.keys(PAID_OFFERS) as OfferKey[];

export function isOfferKey(value: unknown): value is OfferKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PAID_OFFERS, value);
}
