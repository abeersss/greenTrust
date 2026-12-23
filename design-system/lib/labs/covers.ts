import type { LabCoverProps } from "@/components/labs/lab-cover";

type Cover = Omit<LabCoverProps, "locale">;

const DECISION = { en: "Decision Labs · Live case", ar: "مختبرات القرار · قضية حية" };
const CTF = { en: "CTF · Capture the flag", ar: "CTF · التقط العلم" };

/** Cover banner for each Decision Lab, keyed by its route slug. */
export const DECISION_LAB_COVERS: Record<string, Cover> = {
  "first-defender": {
    src: "/images/labs/covers/phishing-hunter.webp",
    alt: { en: "A laptop on an office desk with one suspicious email glowing red in the inbox", ar: "حاسوب على مكتب وفي صندوق البريد رسالة مشبوهة تتوهج بالأحمر" },
    track: DECISION,
    title: { en: "Phishing Hunter™", ar: "صائد التصيّد™" },
    tagline: { en: "08:42. An employee almost clicked. Find out what really happened.", ar: "الساعة ٨:٤٢. موظفة كادت تضغط الرابط. اكتشف ماذا حدث فعلاً." },
  },
  "soc-night-shift": {
    src: "/images/labs/covers/soc-night-shift.webp",
    alt: { en: "A security analyst alone in a dark operations centre facing a wall of alert screens", ar: "محللة أمن وحدها في مركز عمليات مظلم أمام جدار من شاشات التنبيهات" },
    track: DECISION,
    title: { en: "SOC Night Shift™", ar: "مناوبة مركز العمليات الليلية™" },
    tagline: { en: "2 AM. Five alerts, one analyst. Which ones are real?", ar: "الساعة ٢ فجراً. خمسة تنبيهات ومحلل واحد. أيها حقيقي؟" },
  },
  "grcl-innovation": {
    src: "/images/labs/covers/grcl-innovation.webp",
    alt: { en: "An empty boardroom at dusk with five project folders on the table and a risk heat map on the screen", ar: "قاعة مجلس إدارة عند الغروب وعلى الطاولة خمسة ملفات مشاريع وعلى الشاشة خريطة مخاطر" },
    track: DECISION,
    title: { en: "GRCL: Innovation Under Fire™", ar: "GRCL: الابتكار تحت الضغط™" },
    tagline: { en: "Five teams want a fast-track. The board decides tonight.", ar: "خمسة فرق تطلب استثناءً سريعاً. والمجلس يقرر الليلة." },
  },
  "network-guardian": {
    src: "/images/labs/covers/network-guardian.webp",
    alt: { en: "A server room with a glowing network map and a gold shield over the central database", ar: "غرفة خوادم فيها خريطة شبكة مضيئة ودرع ذهبي فوق قاعدة البيانات" },
    track: DECISION,
    title: { en: "Network Guardian™", ar: "حارس الشبكة™" },
    tagline: { en: "A red team is coming. Few controls, two routes in. Close them both.", ar: "فريق الاختراق قادم. ضوابط قليلة وطريقان للدخول. أغلقهما معاً." },
  },
  "data-guardian": {
    src: "/images/labs/covers/data-guardian.webp",
    alt: { en: "Shelves of glowing data folders with gold padlocks, one folder exposed in red light", ar: "رفوف ملفات بيانات مضيئة بأقفال ذهبية، وملف واحد مكشوف بضوء أحمر" },
    track: DECISION,
    title: { en: "Data Guardian™", ar: "حارس البيانات™" },
    tagline: { en: "Five data assets, one audit. The boring-looking one is the dangerous one.", ar: "خمسة أصول بيانات وتدقيق واحد. الأصل الذي يبدو مملاً هو الخطِر." },
  },
  "agent-zero": {
    src: "/images/labs/covers/agent-zero.webp",
    alt: { en: "An AI control room with an agent made of light connected to email, data and cloud, one link glowing red", ar: "غرفة تحكم بالذكاء الاصطناعي فيها وكيل من ضوء متصل بالبريد والبيانات والسحابة، ورابط واحد يتوهج بالأحمر" },
    track: DECISION,
    title: { en: "Agent Zero™", ar: "العميل زيرو™" },
    tagline: { en: "AI agents with real permissions. Allow, restrict, or pull the plug?", ar: "وكلاء ذكاء اصطناعي بصلاحيات حقيقية. تسمح، تقيّد، أم توقفهم؟" },
  },
  "ai-data-exposure": {
    src: "/images/labs/covers/ai-data-exposure.webp",
    alt: { en: "A finance office laptop showing an AI chat with some lines redacted, the clock near five", ar: "حاسوب في مكتب مالي يعرض محادثة ذكاء اصطناعي وبعض الأسطر محجوبة، والساعة تقارب الخامسة" },
    track: DECISION,
    title: { en: "Would you hit Send?", ar: "هل كنت ستضغط إرسال؟" },
    tagline: { en: "4:52 pm. A board summary, an AI assistant, and secrets in the notes.", ar: "الساعة ٤:٥٢ مساءً. ملخص لمجلس الإدارة ومساعد ذكاء اصطناعي وأسرار في الملاحظات." },
  },
  "agent-permission-auction": {
    // Reuses the Decision Labs track artwork until a dedicated cover is made.
    src: "/images/labs/decision.webp",
    alt: { en: "A security lead touching a glowing permission map where some links turn from gold to red", ar: "مسؤولة أمن تلمس خريطة صلاحيات مضيئة تتحول فيها بعض الروابط من الذهبي إلى الأحمر" },
    track: DECISION,
    title: { en: "Agent Permission Auction", ar: "مزاد صلاحيات الوكيل" },
    tagline: { en: "Eight permissions, a budget of 8 risk points, and one poisoned invoice.", ar: "ثماني صلاحيات، وميزانية من ٨ نقاط مخاطر، وفاتورة مسمومة واحدة." },
  },
};

const CTF_COVER_BY_CATEGORY: Record<string, Pick<Cover, "src" | "alt">> = {
  web: {
    src: "/images/labs/covers/ctf-web.webp",
    alt: { en: "A monitor in a dark room showing source code with one line glowing gold", ar: "شاشة في غرفة مظلمة تعرض شيفرة مصدرية وسطر واحد يتوهج بالذهبي" },
  },
  forensics: {
    src: "/images/labs/covers/ctf-forensics.webp",
    alt: { en: "A digital forensics bench with an opened hard drive, a write blocker and a hex dump on screen", ar: "طاولة أدلة رقمية عليها قرص صلب مفتوح وجهاز حجب الكتابة وتفريغ سداسي على الشاشة" },
  },
  crypto: {
    src: "/images/labs/covers/ctf-crypto.webp",
    alt: { en: "A brass cipher wheel next to a laptop showing encrypted blocks and a gold key", ar: "قرص تشفير نحاسي بجانب حاسوب يعرض كتلاً مشفرة ومفتاح ذهبي" },
  },
};

export function ctfCover(category: string, title: { en: string; ar: string }, tagline: { en: string; ar: string }): Cover | null {
  const base = CTF_COVER_BY_CATEGORY[category];
  return base ? { ...base, track: CTF, title, tagline } : null;
}
