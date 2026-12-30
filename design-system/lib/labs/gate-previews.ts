/**
 * What a signed-out visitor sees about each Decision Lab before the
 * login wall (task 37, 29 Dec 2026). Since 14 Dec every lab needs an
 * account; lab pages kept getting views while sessions and sign-ups
 * stayed flat, so the gate now explains the lab first.
 *
 * Medal names and the +50 bonus XP are copied from the production
 * badges / badge_translations rows (read-only query, 29 Dec 2026).
 * Level = challenges.difficulty. Time is kept general ("a few
 * minutes") because no lab has a measured play time; only the AI Data
 * Exposure lab is built around one minute (its own card copy).
 * No em dashes in visible copy (site rule since 25 Dec).
 */
type L = { en: string; ar: string };

/**
 * 30 Dec 2026 (task 38): the same card now also explains the 6 CTF
 * challenges and the Digital Asset Protection course labs. Every fact
 * is optional so a page only shows what is true for it: CTF shows
 * category, stages (with the code's xpReward) and the flag medal;
 * course labs show time and format from the course data, no medal.
 */
export interface LabGatePreview {
  /** Replaces "What you will practise". */
  heading?: L;
  practise: L[];
  time?: L;
  level?: "beginner" | "intermediate";
  medal?: L;
  medalXp?: number;
  category?: L;
  stages?: { count: number; xpMax: number };
  format?: L;
  /** Replaces the default "score, XP and medal are saved" line. */
  body?: L;
  /** Extra line under the facts (e.g. the CTF certificate rule). */
  footnote?: L;
}

const FEW_MINUTES: L = { en: "A few minutes", ar: "بضع دقائق" };

export const LAB_GATE_PREVIEWS: Record<string, LabGatePreview> = {
  "first-defender": {
    practise: [
      { en: "Check the sender and the email headers like an analyst", ar: "افحص المرسل وترويسات البريد كما يفعل المحلل" },
      { en: "Find where a link really goes before anyone clicks", ar: "اكتشف أين يذهب الرابط فعلاً قبل أن يضغطه أحد" },
      { en: "Judge the attachment, then make the call", ar: "قيّم المرفق ثم اتخذ القرار" },
    ],
    time: FEW_MINUTES,
    level: "beginner",
    medal: { en: "Phishing Hunter", ar: "صائد التصيد الاحتيالي" },
    medalXp: 50,
  },
  "network-guardian": {
    practise: [
      { en: "Trace every route an attacker could take to the database", ar: "تتبّع كل طريق قد يسلكه المهاجم إلى قاعدة البيانات" },
      { en: "Place firewalls, a WAF, a DMZ and VLANs with limited slots", ar: "ضع جدران الحماية وWAF وDMZ وVLAN بعدد محدود من الخانات" },
      { en: "Defend perimeter, internal network and hybrid cloud in three missions", ar: "دافع عن المحيط والشبكة الداخلية والسحابة الهجينة في ثلاث مهمات" },
    ],
    time: FEW_MINUTES,
    level: "beginner",
    medal: { en: "Network Guardian", ar: "حارس الشبكة" },
    medalXp: 50,
  },
  "soc-night-shift": {
    practise: [
      { en: "Triage a queue of alerts at 2 AM", ar: "افرز قائمة تنبيهات في الساعة الثانية فجراً" },
      { en: "Tell real incidents from noise", ar: "ميّز الحوادث الحقيقية من الإنذارات الكاذبة" },
      { en: "Decide what to escalate and what to close", ar: "قرر ما يحتاج التصعيد وما يمكن إغلاقه" },
    ],
    time: FEW_MINUTES,
    level: "intermediate",
    medal: { en: "SOC Responder", ar: "مستجيب مركز العمليات" },
    medalXp: 50,
  },
  "data-guardian": {
    practise: [
      { en: "Classify five data assets by sensitivity", ar: "صنّف خمسة أصول بيانات حسب حساسيتها" },
      { en: "Spot the exposed asset that looks harmless", ar: "اكتشف الأصل المكشوف الذي يبدو غير مهم" },
      { en: "Choose the right protection for each one", ar: "اختر الحماية المناسبة لكل أصل" },
    ],
    time: FEW_MINUTES,
    level: "intermediate",
    medal: { en: "Data Guardian", ar: "حارس البيانات" },
    medalXp: 50,
  },
  "grcl-innovation": {
    practise: [
      { en: "Weigh five fast-track requests against real risk", ar: "وازن خمسة طلبات استثناء سريع مقابل المخاطر الفعلية" },
      { en: "Apply Dr. Abeer Alshammari's GRCL framework", ar: "طبّق إطار GRCL للدكتورة عبير الشمري" },
      { en: "Defend your decision before a review board", ar: "دافع عن قرارك أمام مجلس المراجعة" },
    ],
    time: FEW_MINUTES,
    level: "intermediate",
    medal: { en: "GRC Strategist", ar: "استراتيجي الحوكمة والمخاطر والامتثال" },
    medalXp: 50,
  },
  "agent-zero": {
    practise: [
      { en: "Spot permission creep in autonomous AI agents", ar: "اكتشف تضخّم الصلاحيات لدى وكلاء الذكاء الاصطناعي" },
      { en: "Read audit logs and access changes, not just dashboards", ar: "اقرأ سجلات التدقيق وتغييرات الصلاحيات، لا لوحات النشاط فقط" },
      { en: "Allow, restrict or stop each agent", ar: "اسمح لكل وكيل أو قيّده أو أوقفه" },
    ],
    time: FEW_MINUTES,
    level: "intermediate",
    medal: { en: "Agent Zero", ar: "العميل زيرو" },
    medalXp: 50,
  },
  "ai-data-exposure": {
    practise: [
      { en: "Find the secrets hidden in a board summary", ar: "اعثر على الأسرار المخفية في ملخص لمجلس الإدارة" },
      { en: "Redact what an AI assistant does not need", ar: "احجب ما لا يحتاجه مساعد الذكاء الاصطناعي" },
      { en: "Decide whether it should go to AI at all", ar: "قرر هل يجب أن يصل إلى الذكاء الاصطناعي أصلاً" },
    ],
    time: { en: "About one minute", ar: "دقيقة واحدة تقريباً" },
    level: "beginner",
    medal: { en: "CyberAbeer AI Prompt Guardian", ar: "حارس أوامر الذكاء الاصطناعي من CyberAbeer" },
    medalXp: 50,
  },
};

/**
 * CTF gate previews (task 38). Bullets are rewritten from each
 * challenge's shortDescription and stage titles in lib/ctf/challenges.ts
 * without giving away a step or the flag. Medal names = the badge names
 * in that file (production badges flag_* have xp_bonus 50 and no
 * badge_translations rows, read-only query 30 Dec 2026). xpMax = the
 * challenge's xpReward; hints lower the score (server-score.ts). The
 * certificate needs all six flag badges, each only awarded at 80%+
 * (lib/actions/certificate.ts + BADGE_PASS_SCORE).
 */
const CTF_CATEGORY: Record<"web" | "forensics" | "crypto", L> = {
  web: { en: "Web Exploitation", ar: "استغلال الويب" },
  forensics: { en: "Forensics", ar: "التحليل الجنائي الرقمي" },
  crypto: { en: "Cryptography", ar: "التشفير" },
};

const CTF_CERTIFICATE: L = {
  en: "Capture all 6 flags with 80% or more on each to earn your CyberAbeer CTF certificate.",
  ar: "التقط الأعلام الستة كلها بنتيجة ٨٠٪ أو أكثر في كل منها لتحصل على شهادة CyberAbeer CTF.",
};

function ctf(
  category: keyof typeof CTF_CATEGORY,
  level: "beginner" | "intermediate",
  stages: number,
  xpMax: number,
  medal: L,
  practise: [L, L, L],
): LabGatePreview {
  return {
    practise,
    category: CTF_CATEGORY[category],
    level,
    stages: { count: stages, xpMax },
    medal,
    medalXp: 50,
    footnote: CTF_CERTIFICATE,
  };
}

export const CTF_GATE_PREVIEWS: Record<string, LabGatePreview> = {
  "web-hidden-in-plain-sight": ctf("web", "beginner", 2, 100, { en: "Hidden in Plain Sight", ar: "مخفي في العلن" }, [
    { en: "Read the raw HTML of a staff login page the way an attacker does", ar: "اقرأ شيفرة HTML الخام لصفحة دخول الموظفين كما يفعل المهاجم" },
    { en: "Spot what developers leave behind for every visitor to see", ar: "اكتشف ما يتركه المطورون ظاهراً لكل زائر" },
    { en: "Follow the trail to a second page and capture the flag", ar: "تتبّع الأثر إلى صفحة ثانية والتقط العلم" },
  ]),
  "web-broken-access-control": ctf("web", "intermediate", 2, 150, { en: "Broken Access Control", ar: "تحكم وصول مكسور" }, [
    { en: "Enumerate user IDs through a search endpoint", ar: "استكشف معرّفات المستخدمين عبر نقطة بحث" },
    { en: "Test whether a billing API checks who owns each record", ar: "اختبر هل تتحقق واجهة الفوترة من مالك كل سجل" },
    { en: "See why IDOR tops the OWASP API Security risks", ar: "افهم لماذا تتصدر ثغرة IDOR مخاطر OWASP API Security" },
  ]),
  "forensics-suspicious-log": ctf("forensics", "beginner", 2, 100, { en: "Suspicious Log", ar: "سجل مشبوه" }, [
    { en: "Triage a log and find the one line that breaks the pattern", ar: "افرز سجلاً واعثر على السطر الوحيد الذي يخرج عن النمط" },
    { en: "Confirm which IP address sent it", ar: "أكّد عنوان IP الذي أرسله" },
    { en: "Decode a hidden header to recover the flag", ar: "فكّ ترميز ترويسة مخفية لاسترجاع العلم" },
  ]),
  "forensics-deleted-file": ctf("forensics", "intermediate", 2, 150, { en: "The Deleted File", ar: "الملف المحذوف" }, [
    { en: "Compare three fragments recovered from a disk image", ar: "قارن ثلاثة أجزاء مسترجَعة من صورة قرص" },
    { en: "Choose the one worth pulling, as real triage tools do", ar: "اختر الجزء الذي يستحق الاستخراج كما تفعل أدوات الفرز الحقيقية" },
    { en: "Read a hex dump to rebuild a \"deleted\" flag", ar: "اقرأ تفريغاً ست عشرياً لإعادة بناء علم «محذوف»" },
  ]),
  "crypto-caesars-mistake": ctf("crypto", "beginner", 2, 100, { en: "Caesar's Mistake", ar: "خطأ قيصر" }, [
    { en: "Use a known-plaintext crib to attack a classic cipher", ar: "استخدم نصاً معروفاً لمهاجمة شيفرة كلاسيكية" },
    { en: "Recover the shift the sender used", ar: "استرجع الإزاحة التي استخدمها المرسل" },
    { en: "Decode the full message and capture the flag", ar: "فك تشفير الرسالة كاملة والتقط العلم" },
  ]),
  "crypto-weak-key": ctf("crypto", "intermediate", 3, 150, { en: "The Weak Key", ar: "المفتاح الضعيف" }, [
    { en: "Call out a false claim of \"encryption\"", ar: "فنّد ادعاءً كاذباً بـ«التشفير»" },
    { en: "Find the real configuration key", ar: "اعثر على مفتاح الإعداد الحقيقي" },
    { en: "Peel back two stacked encodings to recover the flag", ar: "أزل طبقتين متراكبتين من الترميز لاسترجاع العلم" },
  ]),
};
