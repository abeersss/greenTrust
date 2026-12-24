// Generated from the course source (gen/site_data.py). Edit the source, not this file.
import type { Bi } from "./dap-course";
export interface CourseLabMeta { title: Bi; day: number; exercise: string; desc: Bi; steps: Bi[] }
export const COURSE_LABS: Record<string, CourseLabMeta> = {
 "asset-hunt": {
  "title": {
   "en": "Asset Hunt",
   "ar": "صيد الأصول"
  },
  "day": 1,
  "exercise": "1.1",
  "desc": {
   "en": "Find 12 hidden assets in a site-walk report and mark those without an owner.",
   "ar": "العثور على 12 أصلاً في تقرير جولة ميدانية وتحديد ما ليس له مالك."
  },
  "steps": [
   {
    "en": "Read the site-walk report below as a team.",
    "ar": "اقرؤوا تقرير الجولة الميدانية أدناه كمجموعة."
   },
   {
    "en": "Underline everything that stores, processes or carries information.",
    "ar": "ضعوا خطاً تحت كل ما يخزن المعلومات أو يعالجها أو ينقلها."
   },
   {
    "en": "Write each asset once and give it a type: hardware, software, data, service or cloud.",
    "ar": "اكتبوا كل أصل مرة واحدة وحددوا نوعه: جهاز أو برنامج أو بيانات أو خدمة أو سحابة."
   },
   {
    "en": "Star the assets that seem to have no owner.",
    "ar": "ضعوا نجمة على الأصول التي يبدو أنها بلا مالك."
   }
  ]
 },
 "risk-board": {
  "title": {
   "en": "Risk Board",
   "ar": "لوحة المخاطر"
  },
  "day": 2,
  "exercise": "2.3",
  "desc": {
   "en": "Score eight risks and see them appear on a live 5×5 heat map.",
   "ar": "تقييم ثمانية مخاطر ومشاهدتها على خريطة حرارية 5×5 حية."
  },
  "steps": [
   {
    "en": "Read each risk and the evidence beside it.",
    "ar": "اقرؤوا كل خطر والدليل المذكور معه."
   },
   {
    "en": "Agree on likelihood (1–5) and impact (1–5), then multiply.",
    "ar": "اتفقوا على الاحتمال (1–5) والأثر (1–5) ثم اضربوهما."
   },
   {
    "en": "Levels: 1–4 Low, 5–9 Medium, 10–16 High, 20–25 Critical.",
    "ar": "المستويات: 1–4 منخفض، 5–9 متوسط، 10–16 عالٍ، 20–25 حرج."
   },
   {
    "en": "Name the risk owner. Only two risks may be Critical.",
    "ar": "حددوا مالك الخطر. يُسمح بخطرين حرجين فقط."
   }
  ]
 },
 "traffic-detective": {
  "title": {
   "en": "Traffic Detective",
   "ar": "محقق الشبكة"
  },
  "day": 3,
  "exercise": "3.2",
  "desc": {
   "en": "Use display filters on 81 synthetic packets to find four problems.",
   "ar": "استخدام مرشحات العرض على 81 حزمة اصطناعية لاكتشاف أربع مشكلات."
  },
  "steps": [
   {
    "en": "Open LongLing_Traffic_Lab.pcap in Wireshark, or open the Traffic Detective lab on the course page.",
    "ar": "افتح LongLing_Traffic_Lab.pcap في Wireshark، أو افتح مختبر «محقق الشبكة» من صفحة الدورة."
   },
   {
    "en": "Type the suggested filter in the filter bar and press Enter.",
    "ar": "اكتب المرشح المقترح في شريط الترشيح واضغط Enter."
   },
   {
    "en": "Answer each question and write the packet number that proves it.",
    "ar": "أجب عن كل سؤال واكتب رقم الحزمة التي تثبت الإجابة."
   },
   {
    "en": "Propose one control for each problem.",
    "ar": "اقترح ضابطاً واحداً لكل مشكلة."
   },
   {
    "en": "Use the saved file only. Never capture live traffic without written permission.",
    "ar": "استخدم الملف المحفوظ فقط، ولا تلتقط حركة حية دون إذن مكتوب."
   }
  ]
 },
 "access-review": {
  "title": {
   "en": "Access Review",
   "ar": "مراجعة الصلاحيات"
  },
  "day": 3,
  "exercise": "3.4",
  "desc": {
   "en": "Decide keep, reduce or remove for eight accounts.",
   "ar": "قرار الإبقاء أو التقليص أو الإلغاء لثمانية حسابات."
  },
  "steps": [
   {
    "en": "Read each account and its facts.",
    "ar": "اقرؤوا كل حساب وحقائقه."
   },
   {
    "en": "Choose Keep, Reduce or Remove.",
    "ar": "اختاروا: إبقاء أو تقليص أو إلغاء."
   },
   {
    "en": "Write the rule that supports you: least privilege, separation of duties, leaver, shared account.",
    "ar": "اكتبوا القاعدة الداعمة: أقل صلاحية أو فصل المهام أو مغادر أو حساب مشترك."
   },
   {
    "en": "Prepare one sentence for the manager who objects.",
    "ar": "جهزوا جملة واحدة للمدير المعترض."
   }
  ]
 },
 "recovery-commander": {
  "title": {
   "en": "Recovery Commander",
   "ar": "قائد التعافي"
  },
  "day": 5,
  "exercise": "5.3",
  "desc": {
   "en": "Set the restore order for seven services and watch the timeline.",
   "ar": "تحديد ترتيب استعادة سبع خدمات ومشاهدة الجدول الزمني."
  },
  "steps": [
   {
    "en": "Study duration, dependency and RTO of each task.",
    "ar": "ادرسوا مدة كل مهمة واعتمادياتها وقيمة RTO."
   },
   {
    "en": "Decide the priority order. Each crew takes the next task whose dependencies are finished.",
    "ar": "حددوا ترتيب الأولوية. يأخذ كل فريق المهمة التالية التي اكتملت اعتمادياتها."
   },
   {
    "en": "Write start and finish hours; check every RTO.",
    "ar": "اكتبوا ساعة البدء والانتهاء وتحققوا من كل RTO."
   },
   {
    "en": "Complete the plan: person in charge, clean-system check, next test date.",
    "ar": "استكملوا الخطة: المسؤول والتحقق من نظافة النظام وموعد الاختبار القادم."
   }
  ]
 },
 "quiz-1": {
  "title": {
   "en": "Day 1 assessment",
   "ar": "تقييم اليوم 1"
  },
  "day": 1,
  "exercise": "",
  "desc": {
   "en": "Eight questions. Pass mark: 6.",
   "ar": "ثمانية أسئلة. درجة النجاح: 6."
  },
  "steps": []
 },
 "quiz-2": {
  "title": {
   "en": "Day 2 assessment",
   "ar": "تقييم اليوم 2"
  },
  "day": 2,
  "exercise": "",
  "desc": {
   "en": "Eight questions. Pass mark: 6.",
   "ar": "ثمانية أسئلة. درجة النجاح: 6."
  },
  "steps": []
 },
 "quiz-3": {
  "title": {
   "en": "Day 3 assessment",
   "ar": "تقييم اليوم 3"
  },
  "day": 3,
  "exercise": "",
  "desc": {
   "en": "Eight questions. Pass mark: 6.",
   "ar": "ثمانية أسئلة. درجة النجاح: 6."
  },
  "steps": []
 },
 "quiz-4": {
  "title": {
   "en": "Day 4 assessment",
   "ar": "تقييم اليوم 4"
  },
  "day": 4,
  "exercise": "",
  "desc": {
   "en": "Eight questions. Pass mark: 6.",
   "ar": "ثمانية أسئلة. درجة النجاح: 6."
  },
  "steps": []
 },
 "quiz-5": {
  "title": {
   "en": "Day 5 assessment",
   "ar": "تقييم اليوم 5"
  },
  "day": 5,
  "exercise": "",
  "desc": {
   "en": "Eight questions. Pass mark: 6.",
   "ar": "ثمانية أسئلة. درجة النجاح: 6."
  },
  "steps": []
 }
};
export type StorySeg = string | { id: string; text: string };
export const HUNT_STORY: { en: StorySeg[]; ar: StorySeg[] } = {
 "en": [
  "SITE-WALK REPORT. Long Ling Services Authority, ",
  {
   "id": "p1",
   "text": "600 staff"
  },
  ". Citizens renew licences through the ",
  {
   "id": "p2",
   "text": "e-Services Portal"
  },
  ", which reads the ",
  {
   "id": "p3",
   "text": "customer database"
  },
  " (national IDs, payment references). HR runs ",
  {
   "id": "p4",
   "text": "payroll on its own system"
  },
  ". ",
  {
   "id": "p5",
   "text": "Email and shared documents"
  },
  " are in the cloud. Everyone signs in through ",
  {
   "id": "p6",
   "text": "one directory server"
  },
  ". Contracts sit on a ",
  {
   "id": "p7",
   "text": "file server"
  },
  " in ",
  {
   "id": "p8",
   "text": "room 204"
  },
  "; ",
  {
   "id": "p9",
   "text": "the firewall and core switch"
  },
  " are in ",
  {
   "id": "p10",
   "text": "the same rack"
  },
  ", next to ",
  {
   "id": "p11",
   "text": "the backup server"
  },
  ", which is on the same network. In the corner ",
  {
   "id": "p12",
   "text": "an old server labelled “temp – licence archive”"
  },
  " is still running; no one at ",
  {
   "id": "p13",
   "text": "the desk"
  },
  " knows who uses it. The finance manager works from ",
  {
   "id": "p14",
   "text": "a laptop that travels"
  },
  ". ",
  {
   "id": "p15",
   "text": "The public website"
  },
  " shows brochures. The ",
  {
   "id": "p16",
   "text": "monthly cloud bill"
  },
  " lists ",
  {
   "id": "p17",
   "text": "a storage bucket called “test-export”"
  },
  "."
 ],
 "ar": [
  "تقرير الجولة الميدانية. هيئة لونج لينج للخدمات، ",
  {
   "id": "p1",
   "text": "600 موظف"
  },
  ". يجدد المواطنون تراخيصهم عبر ",
  {
   "id": "p2",
   "text": "بوابة الخدمات الإلكترونية"
  },
  " التي تقرأ من ",
  {
   "id": "p3",
   "text": "قاعدة بيانات العملاء"
  },
  " (الأرقام المدنية ومراجع الدفع). تدير الموارد البشرية ",
  {
   "id": "p4",
   "text": "الرواتب على نظامها الخاص"
  },
  ". ",
  {
   "id": "p5",
   "text": "البريد والمستندات المشتركة"
  },
  " في السحابة. يسجل الجميع الدخول عبر ",
  {
   "id": "p6",
   "text": "خادم دليل واحد"
  },
  ". العقود على ",
  {
   "id": "p7",
   "text": "خادم ملفات"
  },
  " في ",
  {
   "id": "p8",
   "text": "الغرفة 204"
  },
  "، وفي ",
  {
   "id": "p10",
   "text": "الخزانة نفسها"
  },
  " ",
  {
   "id": "p9",
   "text": "جدار الحماية والمحوّل الرئيسي"
  },
  " بجانب ",
  {
   "id": "p11",
   "text": "خادم النسخ الاحتياطي"
  },
  " المتصل بالشبكة نفسها. في ",
  {
   "id": "p13",
   "text": "الزاوية"
  },
  " ",
  {
   "id": "p12",
   "text": "خادم قديم مكتوب عليه «مؤقت – أرشيف التراخيص»"
  },
  " ما زال يعمل ولا يعرف أحد من يستخدمه. تعمل مديرة المالية من ",
  {
   "id": "p14",
   "text": "حاسوب محمول تتنقل به"
  },
  ". يعرض ",
  {
   "id": "p15",
   "text": "الموقع العام"
  },
  " كتيبات تعريفية. وتظهر في ",
  {
   "id": "p16",
   "text": "الفاتورة السحابية الشهرية"
  },
  " ",
  {
   "id": "p17",
   "text": "حاوية تخزين باسم «test-export»"
  },
  "."
 ]
};
export const HUNT_NAMES: Record<string, Bi> = {
 "p1": {
  "en": "600 staff",
  "ar": "600 موظف"
 },
 "p2": {
  "en": "e-Services Portal",
  "ar": "بوابة الخدمات الإلكترونية"
 },
 "p3": {
  "en": "Customer database",
  "ar": "قاعدة بيانات العملاء"
 },
 "p4": {
  "en": "HR and payroll system",
  "ar": "نظام الموارد البشرية والرواتب"
 },
 "p5": {
  "en": "Cloud email and documents",
  "ar": "البريد والمستندات السحابية"
 },
 "p6": {
  "en": "Identity directory server",
  "ar": "خادم دليل الهوية"
 },
 "p7": {
  "en": "File server (contracts)",
  "ar": "خادم الملفات (العقود)"
 },
 "p8": {
  "en": "Room 204",
  "ar": "الغرفة 204"
 },
 "p9": {
  "en": "Firewall and core switch",
  "ar": "جدار الحماية والمحوّل الرئيسي"
 },
 "p10": {
  "en": "The rack",
  "ar": "الخزانة"
 },
 "p11": {
  "en": "Backup server",
  "ar": "خادم النسخ الاحتياطي"
 },
 "p12": {
  "en": "Old “temp” server",
  "ar": "الخادم القديم «المؤقت»"
 },
 "p13": {
  "en": "The desk / corner",
  "ar": "المكتب / الزاوية"
 },
 "p14": {
  "en": "Finance laptop",
  "ar": "حاسوب المالية"
 },
 "p15": {
  "en": "Public website",
  "ar": "الموقع العام"
 },
 "p16": {
  "en": "Cloud bill",
  "ar": "الفاتورة السحابية"
 },
 "p17": {
  "en": "“test-export” bucket",
  "ar": "حاوية «test-export»"
 }
};
export const RISKS: Bi[] = [
 {
  "en": "R1 Exposed “test-export” bucket. Public link found this week.",
  "ar": "خ1 حاوية «test-export» مكشوفة. وُجد رابط عام هذا الأسبوع."
 },
 {
  "en": "R2 Ransomware reaches the backup server. Same network, no offline copy.",
  "ar": "خ2 وصول الفدية إلى خادم النسخ. الشبكة نفسها ولا نسخة منفصلة."
 },
 {
  "en": "R3 Unpatched “temp” server taken over. No updates since 2020; internal only.",
  "ar": "خ3 السيطرة على الخادم «المؤقت» غير المحدّث. بلا تحديث منذ 2020، داخلي فقط."
 },
 {
  "en": "R4 Fake supplier invoice paid. Two attempts last quarter, both caught.",
  "ar": "خ4 دفع فاتورة مورّد مزورة. محاولتان في الربع الماضي وكُشفتا."
 },
 {
  "en": "R5 Finance laptop lost while travelling. Disk is encrypted.",
  "ar": "خ5 فقدان حاسوب المالية أثناء السفر. القرص مشفّر."
 },
 {
  "en": "R6 Public website defaced. Static pages, managed host.",
  "ar": "خ6 تشويه الموقع العام. صفحات ثابتة واستضافة مُدارة."
 },
 {
  "en": "R7 Former staff keep directory accounts. 14 found active.",
  "ar": "خ7 بقاء حسابات موظفين سابقين. وُجد 14 حساباً نشطاً."
 },
 {
  "en": "R8 Data-centre flood. Ground floor; one minor leak in ten years.",
  "ar": "خ8 غمر مركز البيانات. الطابق الأرضي؛ تسرب بسيط واحد خلال عشر سنوات."
 }
];
export const RISK_OWNERS: Record<string, Bi> = {
 "cs": {
  "en": "Head of Citizen Services",
  "ar": "رئيس خدمة المواطنين"
 },
 "it": {
  "en": "IT Director",
  "ar": "مدير نظم المعلومات"
 },
 "dg": {
  "en": "Director general assigns",
  "ar": "يعيّنه المدير العام"
 },
 "fin": {
  "en": "Finance Manager",
  "ar": "مدير المالية"
 },
 "com": {
  "en": "Communications Manager",
  "ar": "مدير الاتصال"
 },
 "hr": {
  "en": "HR Director",
  "ar": "مدير الموارد البشرية"
 },
 "fac": {
  "en": "Facilities Manager",
  "ar": "مدير المرافق"
 }
};
export const ACCOUNTS: Bi[] = [
 {
  "en": "Salma, HR officer: read and write on HR system.",
  "ar": "سلمى، موظفة موارد بشرية: قراءة وكتابة على نظام الموارد البشرية."
 },
 {
  "en": "Khaled left in June: directory account active, email forwards outside.",
  "ar": "خالد غادر في يونيو: حسابه نشط وبريده يُحوَّل إلى الخارج."
 },
 {
  "en": "“admin” account shared by four IT staff.",
  "ar": "حساب «admin» يستخدمه أربعة من موظفي التقنية."
 },
 {
  "en": "Noura moved from Finance to Legal: still approves payments.",
  "ar": "نورة انتقلت من المالية إلى القانونية: ما زالت تعتمد المدفوعات."
 },
 {
  "en": "Backup service account: domain administrator, runs nightly.",
  "ar": "حساب خدمة النسخ: مسؤول نطاق ويعمل كل ليلة."
 },
 {
  "en": "Finance clerk creates suppliers and approves their payments.",
  "ar": "كاتب مالي ينشئ المورّدين ويعتمد دفعاتهم."
 },
 {
  "en": "Contractor VPN: project ends in two months, access to one server.",
  "ar": "اتصال متعاقد عن بُعد: ينتهي مشروعه بعد شهرين ويصل إلى خادم واحد."
 },
 {
  "en": "Director general: read access to every shared folder.",
  "ar": "المدير العام: قراءة كل المجلدات المشتركة."
 }
];
export interface RecoveryTask { id: string; name: Bi; hours: number; needs: string[]; rto: number }
export const RECOVERY: RecoveryTask[] = [
 {
  "id": "net",
  "name": {
   "en": "Clean network zone",
   "ar": "منطقة شبكة نظيفة"
  },
  "hours": 2,
  "needs": [],
  "rto": 2
 },
 {
  "id": "id",
  "name": {
   "en": "Identity directory",
   "ar": "دليل الهوية"
  },
  "hours": 3,
  "needs": [
   "net"
  ],
  "rto": 6
 },
 {
  "id": "db",
  "name": {
   "en": "Customer database",
   "ar": "قاعدة بيانات العملاء"
  },
  "hours": 5,
  "needs": [
   "id"
  ],
  "rto": 12
 },
 {
  "id": "portal",
  "name": {
   "en": "Licence portal",
   "ar": "بوابة التراخيص"
  },
  "hours": 3,
  "needs": [
   "db"
  ],
  "rto": 16
 },
 {
  "id": "pay",
  "name": {
   "en": "Payroll",
   "ar": "الرواتب"
  },
  "hours": 4,
  "needs": [
   "id"
  ],
  "rto": 20
 },
 {
  "id": "mail",
  "name": {
   "en": "Email",
   "ar": "البريد"
  },
  "hours": 3,
  "needs": [
   "id"
  ],
  "rto": 24
 },
 {
  "id": "web",
  "name": {
   "en": "Public website",
   "ar": "الموقع العام"
  },
  "hours": 1,
  "needs": [
   "net"
  ],
  "rto": 48
 }
];
export const QUIZZES: Record<string, { q: Bi; opts: Bi[] }[]> = {
 "quiz-1": [
  {
   "q": {
    "en": "A file is encrypted by ransomware and nobody can open it. Which principle is hit first?",
    "ar": "شفّر برنامج فدية ملفاً ولم يعد أحد قادراً على فتحه. أي مبدأ تأثر أولاً؟"
   },
   "opts": [
    {
     "en": "Confidentiality",
     "ar": "السرية"
    },
    {
     "en": "Availability",
     "ar": "التوافر"
    },
    {
     "en": "Classification",
     "ar": "التصنيف"
    },
    {
     "en": "Ownership",
     "ar": "الملكية"
    }
   ]
  },
  {
   "q": {
    "en": "Who decides who may access the payroll system?",
    "ar": "من يقرر من يصل إلى نظام الرواتب؟"
   },
   "opts": [
    {
     "en": "The database administrator",
     "ar": "مدير قاعدة البيانات"
    },
    {
     "en": "The software supplier",
     "ar": "مورّد البرنامج"
    },
    {
     "en": "The HR Director as asset owner",
     "ar": "مدير الموارد البشرية بصفته مالك الأصل"
    },
    {
     "en": "Any manager",
     "ar": "أي مدير"
    }
   ]
  },
  {
   "q": {
    "en": "Which source is most likely to reveal a forgotten cloud bucket?",
    "ar": "أي مصدر يُرجح أن يكشف حاوية سحابية منسية؟"
   },
   "opts": [
    {
     "en": "The cloud bill",
     "ar": "الفاتورة السحابية"
    },
    {
     "en": "The staff phone list",
     "ar": "قائمة هواتف الموظفين"
    },
    {
     "en": "The website brochure",
     "ar": "كتيب الموقع"
    },
    {
     "en": "The visitor log",
     "ar": "سجل الزوار"
    }
   ]
  },
  {
   "q": {
    "en": "A file is named “lunch-menu.xlsx” but contains national IDs. Its level is:",
    "ar": "ملف اسمه «lunch-menu.xlsx» يحتوي أرقاماً مدنية. ما مستواه؟"
   },
   "opts": [
    {
     "en": "Public",
     "ar": "عام"
    },
    {
     "en": "Internal",
     "ar": "داخلي"
    },
    {
     "en": "Restricted",
     "ar": "مقيّد"
    },
    {
     "en": "No level until renamed",
     "ar": "بلا مستوى حتى يُعاد تسميته"
    }
   ]
  },
  {
   "q": {
    "en": "What should you write when an asset has no owner?",
    "ar": "ماذا تكتب عندما لا يوجد مالك للأصل؟"
   },
   "opts": [
    {
     "en": "Leave the cell blank",
     "ar": "تترك الخانة فارغة"
    },
    {
     "en": "Your own name",
     "ar": "اسمك"
    },
    {
     "en": "“IT” by default",
     "ar": "«التقنية» تلقائياً"
    },
    {
     "en": "“No owner – escalate” and who must decide",
     "ar": "«بلا مالك – تصعيد» ومن يجب أن يقرر"
    }
   ]
  },
  {
   "q": {
    "en": "Two Internal lists together reveal when a site is unguarded. This is:",
    "ar": "قائمتان داخليتان تكشفان معاً وقت خلو الموقع من الحراسة. هذا مثال على:"
   },
   "opts": [
    {
     "en": "Encryption",
     "ar": "التشفير"
    },
    {
     "en": "Aggregation",
     "ar": "التجميع"
    },
    {
     "en": "Redundancy",
     "ar": "التكرار"
    },
    {
     "en": "Retention",
     "ar": "الاحتفاظ"
    }
   ]
  },
  {
   "q": {
    "en": "Why does the identity directory score so high on criticality?",
    "ar": "لماذا يحصل دليل الهوية على درجة أهمية عالية؟"
   },
   "opts": [
    {
     "en": "It is the newest server",
     "ar": "لأنه أحدث خادم"
    },
    {
     "en": "It costs the most",
     "ar": "لأنه الأعلى تكلفة"
    },
    {
     "en": "Every other system depends on it",
     "ar": "لأن كل الأنظمة تعتمد عليه"
    },
    {
     "en": "It is visible to the public",
     "ar": "لأنه ظاهر للجمهور"
    }
   ]
  },
  {
   "q": {
    "en": "Which action completes the asset lifecycle?",
    "ar": "أي إجراء يكمل دورة حياة الأصل؟"
   },
   "opts": [
    {
     "en": "Buying a licence",
     "ar": "شراء ترخيص"
    },
    {
     "en": "Secure retirement and data disposal",
     "ar": "إخراج آمن من الخدمة وإتلاف البيانات"
    },
    {
     "en": "Adding a user",
     "ar": "إضافة مستخدم"
    },
    {
     "en": "Changing the server name",
     "ar": "تغيير اسم الخادم"
    }
   ]
  }
 ],
 "quiz-2": [
  {
   "q": {
    "en": "Missing software updates are a:",
    "ar": "التحديثات الناقصة هي:"
   },
   "opts": [
    {
     "en": "Threat",
     "ar": "تهديد"
    },
    {
     "en": "Vulnerability",
     "ar": "ثغرة"
    },
    {
     "en": "Risk",
     "ar": "خطر"
    },
    {
     "en": "Control",
     "ar": "ضابط"
    }
   ]
  },
  {
   "q": {
    "en": "Which is the best risk statement?",
    "ar": "أي عبارة خطر هي الأفضل؟"
   },
   "opts": [
    {
     "en": "Hackers",
     "ar": "المخترقون"
    },
    {
     "en": "Old server",
     "ar": "خادم قديم"
    },
    {
     "en": "Because the server is unpatched, it may be taken over, stopping licence renewals",
     "ar": "بسبب عدم تحديث الخادم قد يُسيطر عليه فيتوقف تجديد التراخيص"
    },
    {
     "en": "We need a firewall",
     "ar": "نحتاج إلى جدار حماية"
    }
   ]
  },
  {
   "q": {
    "en": "Likelihood 4 and impact 5 give a score of:",
    "ar": "احتمال 4 وأثر 5 يعطيان درجة:"
   },
   "opts": [
    {
     "en": "20, Critical",
     "ar": "20، حرج"
    },
    {
     "en": "9, Medium",
     "ar": "9، متوسط"
    },
    {
     "en": "45, High",
     "ar": "45، عالٍ"
    },
    {
     "en": "4, Low",
     "ar": "4، منخفض"
    }
   ]
  },
  {
   "q": {
    "en": "Buying cyber insurance is mainly risk:",
    "ar": "شراء التأمين السيبراني هو أساساً:"
   },
   "opts": [
    {
     "en": "Avoidance",
     "ar": "تجنب"
    },
    {
     "en": "Mitigation",
     "ar": "تخفيف"
    },
    {
     "en": "Acceptance",
     "ar": "قبول"
    },
    {
     "en": "Transfer",
     "ar": "نقل"
    }
   ]
  },
  {
   "q": {
    "en": "An outage costs KWD 5,000 and happens three times a year. The annual loss expectancy is:",
    "ar": "يكلف التوقف 5,000 دينار ويتكرر ثلاث مرات سنوياً. الخسارة السنوية المتوقعة:"
   },
   "opts": [
    {
     "en": "KWD 1,667",
     "ar": "1,667 ديناراً"
    },
    {
     "en": "KWD 5,000",
     "ar": "5,000 دينار"
    },
    {
     "en": "KWD 15,000",
     "ar": "15,000 دينار"
    },
    {
     "en": "KWD 50,000",
     "ar": "50,000 دينار"
    }
   ]
  },
  {
   "q": {
    "en": "Who should accept a high risk to the citizen portal?",
    "ar": "من يقبل خطراً عالياً على بوابة المواطنين؟"
   },
   "opts": [
    {
     "en": "The service owner or management",
     "ar": "مالك الخدمة أو الإدارة"
    },
    {
     "en": "The help desk",
     "ar": "مكتب المساعدة"
    },
    {
     "en": "The software vendor",
     "ar": "مورّد البرنامج"
    },
    {
     "en": "Nobody needs to",
     "ar": "لا حاجة إلى أحد"
    }
   ]
  },
  {
   "q": {
    "en": "Reviewing logs every morning is what kind of control?",
    "ar": "مراجعة السجلات كل صباح ضابط من نوع:"
   },
   "opts": [
    {
     "en": "Preventive",
     "ar": "وقائي"
    },
    {
     "en": "Detective",
     "ar": "كاشف"
    },
    {
     "en": "Physical",
     "ar": "مادي"
    },
    {
     "en": "Avoidance",
     "ar": "تجنبي"
    }
   ]
  },
  {
   "q": {
    "en": "A scanner marks a flaw “critical” on an isolated lab machine. Your first step?",
    "ar": "وصف الفاحص ثغرة بأنها «حرجة» في جهاز مختبر معزول. خطوتك الأولى؟"
   },
   "opts": [
    {
     "en": "Shut down the network",
     "ar": "إيقاف الشبكة"
    },
    {
     "en": "Ignore it forever",
     "ar": "تجاهلها نهائياً"
    },
    {
     "en": "Report it to the media",
     "ar": "إبلاغ الإعلام"
    },
    {
     "en": "Check reachability and asset value before ranking",
     "ar": "فحص قابلية الوصول وقيمة الأصل قبل الترتيب"
    }
   ]
  }
 ],
 "quiz-3": [
  {
   "q": {
    "en": "The public web server belongs in the:",
    "ar": "يوضع خادم الويب العام في:"
   },
   "opts": [
    {
     "en": "Restricted zone",
     "ar": "المنطقة المقيّدة"
    },
    {
     "en": "Backup network",
     "ar": "شبكة النسخ الاحتياطي"
    },
    {
     "en": "DMZ",
     "ar": "المنطقة المعزولة DMZ"
    },
    {
     "en": "Finance network",
     "ar": "شبكة المالية"
    }
   ]
  },
  {
   "q": {
    "en": "Which system can block an attack in the traffic path?",
    "ar": "أي نظام يستطيع منع هجوم في مسار الحركة؟"
   },
   "opts": [
    {
     "en": "IPS",
     "ar": "IPS"
    },
    {
     "en": "IDS",
     "ar": "IDS"
    },
    {
     "en": "Asset register",
     "ar": "سجل الأصول"
    },
    {
     "en": "Base64",
     "ar": "Base64"
    }
   ]
  },
  {
   "q": {
    "en": "One laptop tries 20 ports on the database server in one second. This looks like:",
    "ar": "حاسوب يجرّب 20 منفذاً على خادم قاعدة البيانات في ثانية. يبدو هذا:"
   },
   "opts": [
    {
     "en": "A backup",
     "ar": "نسخاً احتياطياً"
    },
    {
     "en": "A port scan",
     "ar": "فحص منافذ"
    },
    {
     "en": "A software update",
     "ar": "تحديث برنامج"
    },
    {
     "en": "Normal browsing",
     "ar": "تصفحاً عادياً"
    }
   ]
  },
  {
   "q": {
    "en": "How should passwords be stored?",
    "ar": "كيف تُخزن كلمات المرور؟"
   },
   "opts": [
    {
     "en": "Base64 encoded",
     "ar": "بترميز Base64"
    },
    {
     "en": "In plain text",
     "ar": "كنص واضح"
    },
    {
     "en": "In a shared file",
     "ar": "في ملف مشترك"
    },
    {
     "en": "Salted and hashed with a slow algorithm",
     "ar": "ببصمة رقمية مع قيمة عشوائية وخوارزمية بطيئة"
    }
   ]
  },
  {
   "q": {
    "en": "HTTPS on a page proves that:",
    "ar": "وجود HTTPS في صفحة يثبت أن:"
   },
   "opts": [
    {
     "en": "The owner is honest",
     "ar": "المالك نزيه"
    },
    {
     "en": "The connection to that site is encrypted",
     "ar": "الاتصال بذلك الموقع مشفّر"
    },
    {
     "en": "The page has no malware",
     "ar": "الصفحة خالية من البرامج الضارة"
    },
    {
     "en": "The site is governmental",
     "ar": "الموقع حكومي"
    }
   ]
  },
  {
   "q": {
    "en": "A clerk can create a supplier and approve its payment. Which principle is broken?",
    "ar": "يستطيع كاتب إنشاء مورّد واعتماد دفعته. أي مبدأ انتُهك؟"
   },
   "opts": [
    {
     "en": "Separation of duties",
     "ar": "فصل المهام"
    },
    {
     "en": "Availability",
     "ar": "التوافر"
    },
    {
     "en": "Encryption at rest",
     "ar": "تشفير التخزين"
    },
    {
     "en": "Redundancy",
     "ar": "التكرار"
    }
   ]
  },
  {
   "q": {
    "en": "Which pair is true multi-factor authentication?",
    "ar": "أي زوج يُعد مصادقة متعددة العوامل؟"
   },
   "opts": [
    {
     "en": "Password and PIN",
     "ar": "كلمة مرور ورقم سري"
    },
    {
     "en": "Two security questions",
     "ar": "سؤالا أمان"
    },
    {
     "en": "Password and security key",
     "ar": "كلمة مرور ومفتاح أمان"
    },
    {
     "en": "Username and password",
     "ar": "اسم مستخدم وكلمة مرور"
    }
   ]
  },
  {
   "q": {
    "en": "Credentials were entered on a fake page. What removes the attacker?",
    "ar": "أُدخلت بيانات الدخول في صفحة مزيفة. ما الذي يُخرج المهاجم؟"
   },
   "opts": [
    {
     "en": "Deleting the email",
     "ar": "حذف الرسالة"
    },
    {
     "en": "Restarting the laptop",
     "ar": "إعادة تشغيل الحاسوب"
    },
    {
     "en": "Waiting for an alert",
     "ar": "انتظار تنبيه"
    },
    {
     "en": "Revoking sessions and resetting credentials",
     "ar": "إلغاء الجلسات وإعادة تعيين بيانات الدخول"
    }
   ]
  }
 ],
 "quiz-4": [
  {
   "q": {
    "en": "What is the first action for a computer showing active ransomware?",
    "ar": "ما الإجراء الأول لجهاز تظهر عليه فدية نشطة؟"
   },
   "opts": [
    {
     "en": "Power it off",
     "ar": "إطفاؤه"
    },
    {
     "en": "Isolate it from the network and keep it on",
     "ar": "عزله عن الشبكة مع إبقائه يعمل"
    },
    {
     "en": "Restore its files",
     "ar": "استعادة ملفاته"
    },
    {
     "en": "Pay the ransom",
     "ar": "دفع الفدية"
    }
   ]
  },
  {
   "q": {
    "en": "An approved change created an alert. This alert is a:",
    "ar": "تسبب تغيير معتمد في تنبيه. هذا التنبيه:"
   },
   "opts": [
    {
     "en": "False positive",
     "ar": "إنذار كاذب"
    },
    {
     "en": "Zero-day",
     "ar": "ثغرة يوم الصفر"
    },
    {
     "en": "Data breach",
     "ar": "اختراق بيانات"
    },
    {
     "en": "Vulnerability",
     "ar": "ثغرة"
    }
   ]
  },
  {
   "q": {
    "en": "Who decides whether to pay a ransom?",
    "ar": "من يقرر دفع الفدية؟"
   },
   "opts": [
    {
     "en": "The help desk",
     "ar": "مكتب المساعدة"
    },
    {
     "en": "The attacker",
     "ar": "المهاجم"
    },
    {
     "en": "Any administrator",
     "ar": "أي مسؤول نظام"
    },
    {
     "en": "Top management with legal advice",
     "ar": "الإدارة العليا مع استشارة قانونية"
    }
   ]
  },
  {
   "q": {
    "en": "Why record a hash when collecting a log file?",
    "ar": "لماذا تُسجل البصمة الرقمية عند جمع ملف سجل؟"
   },
   "opts": [
    {
     "en": "To make it smaller",
     "ar": "لتصغير حجمه"
    },
    {
     "en": "To hide it",
     "ar": "لإخفائه"
    },
    {
     "en": "To show later that it did not change",
     "ar": "لإثبات عدم تغيّره لاحقاً"
    },
    {
     "en": "To encrypt it",
     "ar": "لتشفيره"
    }
   ]
  },
  {
   "q": {
    "en": "Which order is correct?",
    "ar": "أي ترتيب صحيح؟"
   },
   "opts": [
    {
     "en": "Recover, contain, eradicate",
     "ar": "تعافٍ ثم احتواء ثم إزالة"
    },
    {
     "en": "Contain, eradicate, recover",
     "ar": "احتواء ثم إزالة ثم تعافٍ"
    },
    {
     "en": "Eradicate, recover, contain",
     "ar": "إزالة ثم تعافٍ ثم احتواء"
    },
    {
     "en": "Recover, eradicate, contain",
     "ar": "تعافٍ ثم إزالة ثم احتواء"
    }
   ]
  },
  {
   "q": {
    "en": "A good holding statement contains:",
    "ar": "يتضمن البيان الأولي الجيد:"
   },
   "opts": [
    {
     "en": "Facts, action and time of next update",
     "ar": "الحقائق والإجراء وموعد التحديث القادم"
    },
    {
     "en": "The attacker’s name",
     "ar": "اسم المهاجم"
    },
    {
     "en": "A promise that no data was taken",
     "ar": "وعداً بعدم سرقة أي بيانات"
    },
    {
     "en": "Technical details of the flaw",
     "ar": "تفاصيل الثغرة التقنية"
    }
   ]
  },
  {
   "q": {
    "en": "Which evidence is most volatile?",
    "ar": "أي دليل أكثر عرضة للزوال؟"
   },
   "opts": [
    {
     "en": "Printed report",
     "ar": "تقرير مطبوع"
    },
    {
     "en": "Backup tape",
     "ar": "شريط نسخ احتياطي"
    },
    {
     "en": "Email archive",
     "ar": "أرشيف البريد"
    },
    {
     "en": "Computer memory",
     "ar": "ذاكرة الحاسوب"
    }
   ]
  },
  {
   "q": {
    "en": "The purpose of a lessons-learned meeting is to:",
    "ar": "الغرض من اجتماع الدروس المستفادة:"
   },
   "opts": [
    {
     "en": "Find someone to punish",
     "ar": "إيجاد من يُعاقب"
    },
    {
     "en": "Close the ticket quickly",
     "ar": "إغلاق التذكرة بسرعة"
    },
    {
     "en": "Agree on changes with owners and dates",
     "ar": "الاتفاق على تغييرات لها مالكون وتواريخ"
    },
    {
     "en": "Prepare a press release",
     "ar": "إعداد بيان صحفي"
    }
   ]
  }
 ],
 "quiz-5": [
  {
   "q": {
    "en": "RPO describes:",
    "ar": "يصف RPO:"
   },
   "opts": [
    {
     "en": "How long the repair takes",
     "ar": "مدة الإصلاح"
    },
    {
     "en": "How much data, in time, may be lost",
     "ar": "مقدار البيانات الممكن فقدها زمنياً"
    },
    {
     "en": "The cost of the backup",
     "ar": "تكلفة النسخ"
    },
    {
     "en": "The number of staff needed",
     "ar": "عدد الموظفين اللازم"
    }
   ]
  },
  {
   "q": {
    "en": "Which relation is correct?",
    "ar": "أي علاقة صحيحة؟"
   },
   "opts": [
    {
     "en": "RTO is longer than MTD",
     "ar": "RTO أطول من MTD"
    },
    {
     "en": "RTO equals RPO",
     "ar": "RTO يساوي RPO"
    },
    {
     "en": "MTD is always zero",
     "ar": "MTD يساوي صفراً دائماً"
    },
    {
     "en": "RTO is shorter than MTD",
     "ar": "RTO أقصر من MTD"
    }
   ]
  },
  {
   "q": {
    "en": "Who should set how long a service may be down?",
    "ar": "من يحدد مدة التوقف المقبولة لخدمة؟"
   },
   "opts": [
    {
     "en": "The service owner",
     "ar": "مالك الخدمة"
    },
    {
     "en": "The backup vendor",
     "ar": "مورّد النسخ"
    },
    {
     "en": "The attacker",
     "ar": "المهاجم"
    },
    {
     "en": "The newest engineer",
     "ar": "أحدث مهندس"
    }
   ]
  },
  {
   "q": {
    "en": "Which copy best survives stolen administrator rights?",
    "ar": "أي نسخة تصمد أمام سرقة صلاحيات المسؤول؟"
   },
   "opts": [
    {
     "en": "A copy on the same server",
     "ar": "نسخة على الخادم نفسه"
    },
    {
     "en": "A copy on a shared drive",
     "ar": "نسخة على مجلد مشترك"
    },
    {
     "en": "An offline or immutable copy",
     "ar": "نسخة منفصلة أو غير قابلة للتعديل"
    },
    {
     "en": "A copy with a new name",
     "ar": "نسخة باسم جديد"
    }
   ]
  },
  {
   "q": {
    "en": "The portal needs the database and sign-in. What is restored first?",
    "ar": "تحتاج البوابة إلى القاعدة وتسجيل الدخول. ما الذي يُستعاد أولاً؟"
   },
   "opts": [
    {
     "en": "Portal",
     "ar": "البوابة"
    },
    {
     "en": "Sign-in",
     "ar": "تسجيل الدخول"
    },
    {
     "en": "Website brochure",
     "ar": "كتيب الموقع"
    },
    {
     "en": "Email signatures",
     "ar": "تواقيع البريد"
    }
   ]
  },
  {
   "q": {
    "en": "Paper forms at the counter during an outage are:",
    "ar": "النماذج الورقية في الصالة أثناء التوقف هي:"
   },
   "opts": [
    {
     "en": "Disaster recovery",
     "ar": "تعافٍ من الكوارث"
    },
    {
     "en": "Encryption",
     "ar": "تشفير"
    },
    {
     "en": "Eradication",
     "ar": "إزالة"
    },
    {
     "en": "Business continuity",
     "ar": "استمرارية أعمال"
    }
   ]
  },
  {
   "q": {
    "en": "What proves that a backup works?",
    "ar": "ما الذي يثبت أن النسخة الاحتياطية تعمل؟"
   },
   "opts": [
    {
     "en": "A green icon",
     "ar": "رمز أخضر"
    },
    {
     "en": "The supplier’s promise",
     "ar": "وعد المورّد"
    },
    {
     "en": "A timed restore test",
     "ar": "اختبار استعادة مقاس زمنياً"
    },
    {
     "en": "The size of the file",
     "ar": "حجم الملف"
    }
   ]
  },
  {
   "q": {
    "en": "The best measure for a board is:",
    "ar": "أفضل مؤشر لمجلس الإدارة:"
   },
   "opts": [
    {
     "en": "Date and result of the last restore test",
     "ar": "تاريخ آخر اختبار استعادة ونتيجته"
    },
    {
     "en": "Number of cables",
     "ar": "عدد الكابلات"
    },
    {
     "en": "Firewall brand",
     "ar": "علامة جدار الحماية"
    },
    {
     "en": "Server colour",
     "ar": "لون الخادم"
    }
   ]
  }
 ]
};
