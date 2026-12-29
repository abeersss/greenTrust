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

export interface LabGatePreview {
  practise: [L, L, L];
  time: L;
  level: "beginner" | "intermediate";
  medal: L;
  medalXp: number;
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
