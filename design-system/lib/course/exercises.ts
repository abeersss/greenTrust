// Generated from the course source (gen/site_data.py). Edit the source, not this file.
import type { Bi } from "./dap-course";
import { exerciseSlug } from "./slug";
/** Trainee side of every exercise, word for word as in the workbook. A null cell is one the trainee fills in. Model answers are never added here. */
export interface Exercise { id: string; day: number; title: Bi; kind: Bi; duration: Bi; points: number; goal: Bi; material: Bi | null; steps: Bi[]; columns: Bi[]; rows: (Bi | null)[][]; discuss: Bi[]; lab: string | null }
export const EXERCISES: Exercise[] = [
 {
  "id": "1.1",
  "day": 1,
  "title": {
   "en": "The Asset Hunt",
   "ar": "البحث عن الأصول"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Find the digital assets hidden in a site-walk report.",
   "ar": "العثور على الأصول الرقمية المذكورة ضمناً في تقرير جولة ميدانية."
  },
  "material": {
   "en": "SITE-WALK REPORT. Long Ling Services Authority, 600 staff. Citizens renew licences through the e-Services Portal, which reads the customer database (national IDs, payment references). HR runs payroll on its own system. Email and shared documents are in the cloud. Everyone signs in through one directory server. Contracts sit on a file server in room 204; the firewall and core switch are in the same rack, next to the backup server, which is on the same network. In the corner an old server labelled “temp – licence archive” is still running; no one at the desk knows who uses it. The finance manager works from a laptop that travels. The public website shows brochures. The monthly cloud bill lists a storage bucket called “test-export”.",
   "ar": "تقرير الجولة الميدانية. هيئة لونج لينج للخدمات، 600 موظف. يجدد المواطنون تراخيصهم عبر بوابة الخدمات الإلكترونية التي تقرأ من قاعدة بيانات العملاء (الأرقام المدنية ومراجع الدفع). تدير الموارد البشرية الرواتب على نظامها الخاص. البريد والمستندات المشتركة في السحابة. يسجل الجميع الدخول عبر خادم دليل واحد. العقود على خادم ملفات في الغرفة 204، وفي الخزانة نفسها جدار الحماية والمحوّل الرئيسي بجانب خادم النسخ الاحتياطي المتصل بالشبكة نفسها. في الزاوية خادم قديم مكتوب عليه «مؤقت – أرشيف التراخيص» ما زال يعمل ولا يعرف أحد من يستخدمه. تعمل مديرة المالية من حاسوب محمول تتنقل به. يعرض الموقع العام كتيبات تعريفية. وتظهر في الفاتورة السحابية الشهرية حاوية تخزين باسم «test-export»."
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
  ],
  "columns": [
   {
    "en": "Asset found",
    "ar": "الأصل"
   },
   {
    "en": "Type",
    "ar": "النوع"
   },
   {
    "en": "Clue in the report",
    "ar": "الدليل في التقرير"
   },
   {
    "en": "Owner? ★",
    "ar": "المالك؟ ★"
   }
  ],
  "rows": [
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which asset did your team miss, and what made it invisible?",
    "ar": "أي أصل فات مجموعتكم؟ وما الذي جعله غير ظاهر؟"
   },
   {
    "en": "Which non-IT document in the story revealed an asset?",
    "ar": "أي وثيقة غير تقنية في القصة كشفت أصلاً؟"
   }
  ],
  "lab": "/labs/digital-asset-protection/asset-hunt"
 },
 {
  "id": "1.2",
  "day": 1,
  "title": {
   "en": "Build the Digital Asset Inventory",
   "ar": "بناء سجل الأصول الرقمية"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Turn the hunt list into a usable inventory for eight assets.",
   "ar": "تحويل قائمة الأصول إلى سجل قابل للاستخدام لثمانية أصول."
  },
  "material": null,
  "steps": [
   {
    "en": "Choose eight assets; include at least two without an owner.",
    "ar": "اختاروا ثمانية أصول، منها أصلان على الأقل بلا مالك."
   },
   {
    "en": "Fill every column. Write job titles, not names.",
    "ar": "املؤوا كل الأعمدة، واكتبوا المسمى الوظيفي لا اسم الشخص."
   },
   {
    "en": "Mark C, I and A impact as High, Medium or Low.",
    "ar": "قدّروا أثر فقدان السرية والسلامة والتوافر: عالٍ أو متوسط أو منخفض."
   },
   {
    "en": "Exchange sheets and audit three rows of another team.",
    "ar": "تبادلوا الأوراق ودققوا ثلاثة صفوف لمجموعة أخرى."
   }
  ],
  "columns": [
   {
    "en": "ID",
    "ar": "الرمز"
   },
   {
    "en": "Asset",
    "ar": "الأصل"
   },
   {
    "en": "Owner (role)",
    "ar": "المالك (المسمى)"
   },
   {
    "en": "Location",
    "ar": "الموقع"
   },
   {
    "en": "Data held",
    "ar": "البيانات"
   },
   {
    "en": "Class",
    "ar": "التصنيف"
   },
   {
    "en": "C / I / A",
    "ar": "س / ل / ت"
   },
   {
    "en": "Next review",
    "ar": "المراجعة القادمة"
   }
  ],
  "rows": [
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which column was hardest to fill, and what does that say about your own organisation?",
    "ar": "أي عمود كان الأصعب؟ وماذا يعني ذلك عن مؤسستك؟"
   }
  ],
  "lab": null
 },
 {
  "id": "1.3",
  "day": 1,
  "title": {
   "en": "Data Classification Matrix",
   "ar": "مصفوفة تصنيف البيانات"
  },
  "kind": {
   "en": "Pairs",
   "ar": "عمل ثنائي"
  },
  "duration": {
   "en": "20 min",
   "ar": "20 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Classify ten items and give the harm that justifies each label.",
   "ar": "تصنيف عشرة عناصر مع ذكر الضرر الذي يبرر كل تصنيف."
  },
  "material": null,
  "steps": [
   {
    "en": "Work alone first: choose Public, Internal, Confidential or Restricted.",
    "ar": "اعمل منفرداً أولاً: عام أو داخلي أو سري أو مقيّد."
   },
   {
    "en": "Write the harm in five words or fewer.",
    "ar": "اكتب الضرر في خمس كلمات أو أقل."
   },
   {
    "en": "Compare with a partner and agree on one answer.",
    "ar": "قارن مع زميلك واتفقا على إجابة واحدة."
   }
  ],
  "columns": [
   {
    "en": "Information item",
    "ar": "عنصر المعلومات"
   },
   {
    "en": "Level",
    "ar": "المستوى"
   },
   {
    "en": "Harm if exposed",
    "ar": "الضرر عند الكشف"
   }
  ],
  "rows": [
   [
    {
     "en": "Service brochure on the website",
     "ar": "كتيب الخدمات على الموقع"
    },
    null,
    null
   ],
   [
    {
     "en": "Internal phone directory",
     "ar": "دليل الهواتف الداخلي"
    },
    null,
    null
   ],
   [
    {
     "en": "Customer table with national IDs",
     "ar": "جدول العملاء مع الأرقام المدنية"
    },
    null,
    null
   ],
   [
    {
     "en": "Firewall configuration backup",
     "ar": "نسخة من إعدادات جدار الحماية"
    },
    null,
    null
   ],
   [
    {
     "en": "Approved press release (after publication)",
     "ar": "بيان صحفي معتمد (بعد نشره)"
    },
    null,
    null
   ],
   [
    {
     "en": "Draft tender evaluation",
     "ar": "مسودة تقييم مناقصة"
    },
    null,
    null
   ],
   [
    {
     "en": "Staff medical-leave file",
     "ar": "ملف الإجازات المرضية للموظفين"
    },
    null,
    null
   ],
   [
    {
     "en": "Canteen menu for next week",
     "ar": "قائمة طعام المقصف للأسبوع القادم"
    },
    null,
    null
   ],
   [
    {
     "en": "Administrator password vault",
     "ar": "خزنة كلمات مرور المسؤولين"
    },
    null,
    null
   ],
   [
    {
     "en": "Staff list combined with guard shift times",
     "ar": "قائمة الموظفين مع أوقات مناوبات الحراسة"
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which item changed level when combined with another?",
    "ar": "أي عنصر تغيّر مستواه عند جمعه مع عنصر آخر؟"
   }
  ],
  "lab": null
 },
 {
  "id": "1.4",
  "day": 1,
  "title": {
   "en": "Lab: Data Guardian",
   "ar": "مختبر: حارس البيانات"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Audit five data assets with a limited budget and decide which to restrict.",
   "ar": "تدقيق خمسة أصول بيانات بميزانية محدودة وتحديد ما يجب تقييده."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in at cyberabeer.com and open Data Guardian from the link on the course page.",
    "ar": "سجّل الدخول إلى cyberabeer.com وافتح مختبر حارس البيانات من رابط صفحة الدورة."
   },
   {
    "en": "Read all five asset cards before you open any evidence.",
    "ar": "اقرأ بطاقات الأصول الخمسة قبل فتح أي دليل."
   },
   {
    "en": "Spend your seven audit checks where evidence could change your decision.",
    "ar": "استخدم خطوات التدقيق السبع حيث يمكن للدليل أن يغيّر قرارك."
   },
   {
    "en": "Choose Restrict, Monitor access or Leave open for each asset, and note the evidence.",
    "ar": "اختر لكل أصل: تقييد أو مراقبة الوصول أو إبقاء مفتوحاً، ودوّن الدليل."
   },
   {
    "en": "Submit, read the debrief and copy your score.",
    "ar": "أرسل إجاباتك واقرأ التحليل وانسخ نتيجتك."
   }
  ],
  "columns": [
   {
    "en": "Asset",
    "ar": "الأصل"
   },
   {
    "en": "Evidence I opened",
    "ar": "الأدلة التي فتحتها"
   },
   {
    "en": "Decision",
    "ar": "القرار"
   },
   {
    "en": "Result",
    "ar": "النتيجة"
   }
  ],
  "rows": [
   [
    {
     "en": "Customer feedback export",
     "ar": "ملف ملاحظات العملاء"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Legal case archive",
     "ar": "أرشيف القضايا القانونية"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "“prod-mirror-temp” bucket",
     "ar": "حاوية «prod-mirror-temp»"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "New-hire onboarding folder",
     "ar": "مجلد الموظفين الجدد"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Discontinued product survey",
     "ar": "استبيان منتج متوقف"
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which asset sounded dangerous but was well managed?",
    "ar": "أي أصل بدا خطيراً لكنه مُدار جيداً؟"
   },
   {
    "en": "Where in your organisation could a “temp” copy of production data exist?",
    "ar": "أين قد توجد نسخة «مؤقتة» من بيانات الإنتاج في مؤسستك؟"
   }
  ],
  "lab": "/challenge/data-guardian"
 },
 {
  "id": "1.5",
  "day": 1,
  "title": {
   "en": "Asset Protection Challenge",
   "ar": "تحدي حماية الأصول"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Score criticality and spend 100 protection coins where they matter most.",
   "ar": "تقييم الأهمية وتوزيع 100 عملة حماية حيث تحقق أكبر أثر."
  },
  "material": null,
  "steps": [
   {
    "en": "Score each asset 1–5 on service, people, legal and financial impact.",
    "ar": "قيّموا كل أصل من 1 إلى 5 من حيث الأثر على الخدمة والناس والقانون والمال."
   },
   {
    "en": "Add the four scores (maximum 20).",
    "ar": "اجمعوا الدرجات الأربع (الحد الأقصى 20)."
   },
   {
    "en": "Distribute exactly 100 coins.",
    "ar": "وزعوا 100 عملة بالضبط."
   },
   {
    "en": "Defend your top investment in 60 seconds.",
    "ar": "دافعوا عن أكبر استثمار لكم في 60 ثانية."
   }
  ],
  "columns": [
   {
    "en": "Asset",
    "ar": "الأصل"
   },
   {
    "en": "Service",
    "ar": "الخدمة"
   },
   {
    "en": "People",
    "ar": "الناس"
   },
   {
    "en": "Legal",
    "ar": "القانون"
   },
   {
    "en": "Money",
    "ar": "المال"
   },
   {
    "en": "Total /20",
    "ar": "المجموع /20"
   },
   {
    "en": "Coins",
    "ar": "العملات"
   }
  ],
  "rows": [
   [
    {
     "en": "Customer database",
     "ar": "قاعدة بيانات العملاء"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Identity directory",
     "ar": "دليل الهوية"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Backup server",
     "ar": "خادم النسخ الاحتياطي"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "e-Services Portal",
     "ar": "بوابة الخدمات الإلكترونية"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "“test-export” bucket",
     "ar": "حاوية «test-export»"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Public website",
     "ar": "الموقع العام"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "What did you leave under-protected, and who must accept that risk?",
    "ar": "ما الذي تركتموه بحماية أقل؟ ومن يجب أن يقبل هذا الخطر؟"
   }
  ],
  "lab": null
 },
 {
  "id": "2.1",
  "day": 2,
  "title": {
   "en": "Threat, vulnerability or risk?",
   "ar": "تهديد أم ثغرة أم خطر؟"
  },
  "kind": {
   "en": "Pairs",
   "ar": "عمل ثنائي"
  },
  "duration": {
   "en": "15 min",
   "ar": "15 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Sort ten statements correctly.",
   "ar": "تصنيف عشر عبارات تصنيفاً صحيحاً."
  },
  "material": null,
  "steps": [
   {
    "en": "Write T, V or R beside each statement.",
    "ar": "اكتب ت (تهديد) أو ث (ثغرة) أو خ (خطر) بجانب كل عبارة."
   },
   {
    "en": "Compare with a partner.",
    "ar": "قارن مع زميلك."
   },
   {
    "en": "Correct any wrong answer and write why.",
    "ar": "صحح أي إجابة خاطئة واكتب السبب."
   }
  ],
  "columns": [
   {
    "en": "Statement",
    "ar": "العبارة"
   },
   {
    "en": "T / V / R",
    "ar": "ت / ث / خ"
   },
   {
    "en": "Reason",
    "ar": "السبب"
   }
  ],
  "rows": [
   [
    {
     "en": "A criminal group that sends fake invoices",
     "ar": "مجموعة إجرامية ترسل فواتير مزورة"
    },
    null,
    null
   ],
   [
    {
     "en": "The old licence server has had no updates since 2020",
     "ar": "لم يُحدَّث خادم التراخيص القديم منذ 2020"
    },
    null,
    null
   ],
   [
    {
     "en": "Customer data could be published because the bucket is open, leading to fines and lost trust",
     "ar": "قد تُنشر بيانات العملاء لأن الحاوية مفتوحة، مما يؤدي إلى غرامات وفقدان الثقة"
    },
    null,
    null
   ],
   [
    {
     "en": "Summer power cuts",
     "ar": "انقطاع الكهرباء في الصيف"
    },
    null,
    null
   ],
   [
    {
     "en": "Staff reuse the same password on several systems",
     "ar": "يستخدم الموظفون كلمة المرور نفسها في عدة أنظمة"
    },
    null,
    null
   ],
   [
    {
     "en": "The backup server is on the same network as production",
     "ar": "خادم النسخ على الشبكة نفسها مع الأنظمة الأساسية"
    },
    null,
    null
   ],
   [
    {
     "en": "Salaries could be paid late if ransomware locks payroll before month end",
     "ar": "قد تتأخر الرواتب إذا أقفلت الفدية النظام قبل نهاية الشهر"
    },
    null,
    null
   ],
   [
    {
     "en": "An angry former contractor",
     "ar": "متعاقد سابق غاضب"
    },
    null,
    null
   ],
   [
    {
     "en": "No second approval for changing supplier bank details",
     "ar": "لا توجد موافقة ثانية عند تغيير الحساب البنكي للمورّد"
    },
    null,
    null
   ],
   [
    {
     "en": "An employee who clicks quickly when busy may approve a false login request, giving an attacker email access",
     "ar": "قد يوافق موظف منشغل على طلب دخول مزيف فيحصل المهاجم على بريده"
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which statement caused the most argument?",
    "ar": "أي عبارة أثارت أكبر خلاف؟"
   }
  ],
  "lab": null
 },
 {
  "id": "2.2",
  "day": 2,
  "title": {
   "en": "Threat and Vulnerability Assessment",
   "ar": "تقييم التهديدات والثغرات"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Write five complete risk statements from your own inventory.",
   "ar": "كتابة خمس عبارات خطر كاملة من سجل أصولكم."
  },
  "material": null,
  "steps": [
   {
    "en": "Choose five assets from your Day 1 inventory.",
    "ar": "اختاروا خمسة أصول من سجل اليوم الأول."
   },
   {
    "en": "For each, name one threat and one vulnerability.",
    "ar": "حددوا لكل أصل تهديداً واحداً وثغرة واحدة."
   },
   {
    "en": "Complete: “Because…, …may happen, leading to…”.",
    "ar": "أكملوا: «بسبب…، قد يحدث…، مما يؤدي إلى…»."
   },
   {
    "en": "Read another team’s sheet and leave one improvement note.",
    "ar": "اقرؤوا ورقة مجموعة أخرى واتركوا ملاحظة تحسين واحدة."
   }
  ],
  "columns": [
   {
    "en": "Asset",
    "ar": "الأصل"
   },
   {
    "en": "Threat",
    "ar": "التهديد"
   },
   {
    "en": "Vulnerability",
    "ar": "الثغرة"
   },
   {
    "en": "Risk statement (cause – event – impact)",
    "ar": "عبارة الخطر (سبب – حدث – أثر)"
   }
  ],
  "rows": [
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which vulnerability appeared on more than one sheet? What single fix would reduce several risks?",
    "ar": "أي ثغرة تكررت في أكثر من ورقة؟ وما الإصلاح الواحد الذي يقلل عدة مخاطر؟"
   }
  ],
  "lab": null
 },
 {
  "id": "2.3",
  "day": 2,
  "title": {
   "en": "Cybersecurity Risk Register",
   "ar": "سجل المخاطر السيبرانية"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Score eight Long Ling risks and place them on the 5×5 heat map.",
   "ar": "تقييم ثمانية مخاطر لهيئة لونج لينج ووضعها على الخريطة الحرارية 5×5."
  },
  "material": null,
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
  ],
  "columns": [
   {
    "en": "Risk and evidence",
    "ar": "الخطر والدليل"
   },
   {
    "en": "L",
    "ar": "الاحتمال"
   },
   {
    "en": "I",
    "ar": "الأثر"
   },
   {
    "en": "Score",
    "ar": "الدرجة"
   },
   {
    "en": "Level",
    "ar": "المستوى"
   },
   {
    "en": "Owner (role)",
    "ar": "المالك"
   }
  ],
  "rows": [
   [
    {
     "en": "R1 Exposed “test-export” bucket. Public link found this week.",
     "ar": "خ1 حاوية «test-export» مكشوفة. وُجد رابط عام هذا الأسبوع."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R2 Ransomware reaches the backup server. Same network, no offline copy.",
     "ar": "خ2 وصول الفدية إلى خادم النسخ. الشبكة نفسها ولا نسخة منفصلة."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R3 Unpatched “temp” server taken over. No updates since 2020; internal only.",
     "ar": "خ3 السيطرة على الخادم «المؤقت» غير المحدّث. بلا تحديث منذ 2020، داخلي فقط."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R4 Fake supplier invoice paid. Two attempts last quarter, both caught.",
     "ar": "خ4 دفع فاتورة مورّد مزورة. محاولتان في الربع الماضي وكُشفتا."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R5 Finance laptop lost while travelling. Disk is encrypted.",
     "ar": "خ5 فقدان حاسوب المالية أثناء السفر. القرص مشفّر."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R6 Public website defaced. Static pages, managed host.",
     "ar": "خ6 تشويه الموقع العام. صفحات ثابتة واستضافة مُدارة."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R7 Former staff keep directory accounts. 14 found active.",
     "ar": "خ7 بقاء حسابات موظفين سابقين. وُجد 14 حساباً نشطاً."
    },
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "R8 Data-centre flood. Ground floor; one minor leak in ten years.",
     "ar": "خ8 غمر مركز البيانات. الطابق الأرضي؛ تسرب بسيط واحد خلال عشر سنوات."
    },
    null,
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "R8 has the highest possible impact but only a medium score. Would you ignore it?",
    "ar": "للخطر 8 أعلى أثر ممكن ودرجته متوسطة. هل تتجاهله؟"
   },
   {
    "en": "How did encryption change R5?",
    "ar": "كيف غيّر التشفير الخطر 5؟"
   }
  ],
  "lab": "/labs/digital-asset-protection/risk-board"
 },
 {
  "id": "2.4",
  "day": 2,
  "title": {
   "en": "Lab: GRCL – Innovation Under Fire",
   "ar": "مختبر: GRCL – الابتكار تحت الضغط"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Decide five business requests by weighing governance, risk and compliance evidence.",
   "ar": "اتخاذ قرار في خمسة طلبات عمل بموازنة أدلة الحوكمة والمخاطر والامتثال."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in and open GRCL: Innovation Under Fire.",
    "ar": "سجّل الدخول وافتح مختبر GRCL: الابتكار تحت الضغط."
   },
   {
    "en": "Read all five cases, then plan your seven evidence checks.",
    "ar": "اقرأ القضايا الخمس ثم خطط لخطوات الفحص السبع."
   },
   {
    "en": "Choose one decision per case.",
    "ar": "اختر قراراً واحداً لكل قضية."
   },
   {
    "en": "Write the single fact that decided it.",
    "ar": "اكتب الحقيقة الواحدة التي حسمت القرار."
   },
   {
    "en": "Submit and compare your reasoning with the debrief.",
    "ar": "أرسل وقارن منطقك بالتحليل النهائي."
   }
  ],
  "columns": [
   {
    "en": "Case",
    "ar": "القضية"
   },
   {
    "en": "Decision",
    "ar": "القرار"
   },
   {
    "en": "Deciding fact",
    "ar": "الحقيقة الحاسمة"
   },
   {
    "en": "Result",
    "ar": "النتيجة"
   }
  ],
  "rows": [
   [
    {
     "en": "AI customer chatbot, fast launch",
     "ar": "روبوت محادثة ذكي للعملاء، إطلاق سريع"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Customer data for a marketing vendor",
     "ar": "بيانات العملاء لمورّد تسويق"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Permanent emergency-change bypass",
     "ar": "تجاوز دائم لإجراءات التغيير الطارئ"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "New country launch without residency checklist",
     "ar": "الإطلاق في بلد جديد دون قائمة توطين البيانات"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "New AI vendor backed by an executive",
     "ar": "مورّد ذكاء اصطناعي جديد يدعمه مسؤول تنفيذي"
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Who had bypassed authority in the rejected cases?",
    "ar": "من تجاوز صلاحياته في القضايا المرفوضة؟"
   }
  ],
  "lab": "/challenge/grcl-innovation"
 },
 {
  "id": "2.5",
  "day": 2,
  "title": {
   "en": "Board Decision Simulation",
   "ar": "محاكاة قرار مجلس الإدارة"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "35 min",
   "ar": "35 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Spend KWD 60,000 on controls that reduce Long Ling’s top risks, and win the board’s approval.",
   "ar": "إنفاق 60,000 دينار على ضوابط تخفض أعلى مخاطر الهيئة وإقناع المجلس بها."
  },
  "material": {
   "en": "PRICE LIST (training figures, KWD). Close and delete test-export: 0. Offline or immutable backup copy: 18,000. Retire “temp” server and move the archive: 7,000. Multi-factor authentication for all staff: 14,000. Quarterly access review and automatic leaver process: 6,000. Second approval for bank-detail changes: 0. Web application firewall for the portal: 15,000. Security monitoring service, one year: 30,000. Move data centre to upper floor: 45,000.",
   "ar": "قائمة الأسعار (أرقام تدريبية بالدينار). إغلاق وحذف test-export: 0. نسخة احتياطية منفصلة أو غير قابلة للتعديل: 18,000. إخراج الخادم «المؤقت» من الخدمة ونقل الأرشيف: 7,000. مصادقة متعددة العوامل لكل الموظفين: 14,000. مراجعة صلاحيات ربع سنوية وإجراء آلي للمغادرين: 6,000. موافقة ثانية لتغيير الحسابات البنكية: 0. جدار حماية لتطبيقات الويب للبوابة: 15,000. خدمة مراقبة أمنية لمدة سنة: 30,000. نقل مركز البيانات إلى طابق علوي: 45,000."
  },
  "steps": [
   {
    "en": "Choose controls from the price list. The total may not exceed the budget.",
    "ar": "اختاروا الضوابط من قائمة الأسعار دون تجاوز الميزانية."
   },
   {
    "en": "For each, record the risk, treatment, owner and residual level.",
    "ar": "سجلوا لكل ضابط: الخطر والمعالجة والمالك والمستوى المتبقي."
   },
   {
    "en": "Write one sentence for each risk you leave untreated.",
    "ar": "اكتبوا جملة واحدة لكل خطر تركتموه دون معالجة."
   },
   {
    "en": "Present for two minutes and answer one board question.",
    "ar": "اعرضوا خلال دقيقتين وأجيبوا عن سؤال واحد من المجلس."
   }
  ],
  "columns": [
   {
    "en": "Risk",
    "ar": "الخطر"
   },
   {
    "en": "Control chosen",
    "ar": "الضابط المختار"
   },
   {
    "en": "Treatment",
    "ar": "المعالجة"
   },
   {
    "en": "Cost",
    "ar": "التكلفة"
   },
   {
    "en": "Owner",
    "ar": "المالك"
   },
   {
    "en": "Residual",
    "ar": "المتبقي"
   }
  ],
  "rows": [
   [
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    null,
    null,
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which control reduced more than one risk?",
    "ar": "أي ضابط خفّض أكثر من خطر؟"
   },
   {
    "en": "How did you explain residual risk without technical words?",
    "ar": "كيف شرحتم الخطر المتبقي دون كلمات تقنية؟"
   }
  ],
  "lab": null
 },
 {
  "id": "3.1",
  "day": 3,
  "title": {
   "en": "Lab: Network Guardian",
   "ar": "مختبر: حارس الشبكة"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Protect the customer database in three missions with a limited number of controls.",
   "ar": "حماية قاعدة بيانات العملاء في ثلاث مهام بعدد محدود من الضوابط."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in and open Network Guardian.",
    "ar": "سجّل الدخول وافتح مختبر حارس الشبكة."
   },
   {
    "en": "For each mission, draw every route from the internet to the database.",
    "ar": "ارسم في كل مهمة كل مسار من الإنترنت إلى قاعدة البيانات."
   },
   {
    "en": "Place one control on each route before adding extra ones.",
    "ar": "ضع ضابطاً واحداً على كل مسار قبل إضافة غيره."
   },
   {
    "en": "Run the simulated attack and record the result.",
    "ar": "شغّل محاكاة الهجوم وسجّل النتيجة."
   }
  ],
  "columns": [
   {
    "en": "Mission",
    "ar": "المهمة"
   },
   {
    "en": "Routes I found",
    "ar": "المسارات التي وجدتها"
   },
   {
    "en": "Controls placed",
    "ar": "الضوابط"
   },
   {
    "en": "Result",
    "ar": "النتيجة"
   }
  ],
  "rows": [
   [
    {
     "en": "1 Basic perimeter (2 slots)",
     "ar": "1 المحيط الأساسي (خانتان)"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "2 Internal segmentation (3 slots)",
     "ar": "2 تقسيم الشبكة الداخلية (3 خانات)"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "3 Hybrid cloud and remote access (3 slots)",
     "ar": "3 السحابة الهجينة والوصول عن بُعد (3 خانات)"
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which control protected more than one asset?",
    "ar": "أي ضابط حمى أكثر من أصل؟"
   }
  ],
  "lab": "/challenge/network-guardian"
 },
 {
  "id": "3.2",
  "day": 3,
  "title": {
   "en": "Lab: Traffic Detective",
   "ar": "مختبر: محقق الشبكة"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "35 min",
   "ar": "35 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Find four security problems in a saved Long Ling traffic file.",
   "ar": "اكتشاف أربع مشكلات أمنية في ملف حركة محفوظ من شبكة الهيئة."
  },
  "material": null,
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
  ],
  "columns": [
   {
    "en": "Question",
    "ar": "السؤال"
   },
   {
    "en": "Filter to try",
    "ar": "المرشح المقترح"
   },
   {
    "en": "Answer and packet no.",
    "ar": "الإجابة ورقم الحزمة"
   },
   {
    "en": "Control",
    "ar": "الضابط"
   }
  ],
  "rows": [
   [
    {
     "en": "Which user’s password travels in clear text?",
     "ar": "كلمة مرور أي مستخدم تنتقل دون تشفير؟"
    },
    {
     "en": "http.request.method == \"POST\"",
     "ar": "http.request.method == \"POST\""
    },
    null,
    null
   ],
   [
    {
     "en": "Which machine is scanning the database server, and how many ports does it try?",
     "ar": "أي جهاز يفحص خادم قاعدة البيانات؟ وكم منفذاً يجرّب؟"
    },
    {
     "en": "tcp.flags.syn==1 && tcp.flags.ack==0",
     "ar": "tcp.flags.syn==1 && tcp.flags.ack==0"
    },
    null,
    null
   ],
   [
    {
     "en": "Which three ports answered as open?",
     "ar": "ما المنافذ الثلاثة التي أجابت بأنها مفتوحة؟"
    },
    {
     "en": "tcp.flags.syn==1 && tcp.flags.ack==1 && ip.src==10.20.3.5",
     "ar": "tcp.flags.syn==1 && tcp.flags.ack==1 && ip.src==10.20.3.5"
    },
    null,
    null
   ],
   [
    {
     "en": "Which machine contacts the same strange domain every 60 seconds?",
     "ar": "أي جهاز يتصل بالنطاق الغريب نفسه كل 60 ثانية؟"
    },
    {
     "en": "dns",
     "ar": "dns"
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which problem would a firewall miss completely?",
    "ar": "أي مشكلة لن يلاحظها جدار الحماية إطلاقاً؟"
   },
   {
    "en": "Which finding must be reported today, not next week?",
    "ar": "أي اكتشاف يجب الإبلاغ عنه اليوم لا الأسبوع القادم؟"
   }
  ],
  "lab": "/labs/digital-asset-protection/traffic-detective"
 },
 {
  "id": "3.3",
  "day": 3,
  "title": {
   "en": "Lab: Encrypted or only hidden? (The Weak Key)",
   "ar": "مختبر: مشفّر أم مخفي فقط؟ (المفتاح الضعيف)"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "15 min",
   "ar": "15 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Choose the right protection for six cases, then prove that encoding is not encryption.",
   "ar": "اختيار الحماية المناسبة لست حالات، ثم إثبات أن الترميز ليس تشفيراً."
  },
  "material": null,
  "steps": [
   {
    "en": "Complete the table alone: encryption, hashing or encoding.",
    "ar": "أكمل الجدول منفرداً: تشفير أو بصمة رقمية أو ترميز."
   },
   {
    "en": "Log in and open the CTF challenge The Weak Key.",
    "ar": "سجّل الدخول وافتح تحدي «المفتاح الضعيف»."
   },
   {
    "en": "Read the comment, find the odd value and remove the layers.",
    "ar": "اقرأ التعليق واعثر على القيمة الغريبة وأزل الطبقات."
   },
   {
    "en": "Write down how many secret keys you needed.",
    "ar": "اكتب عدد المفاتيح السرية التي احتجت إليها."
   }
  ],
  "columns": [
   {
    "en": "Situation",
    "ar": "الحالة"
   },
   {
    "en": "Right method",
    "ar": "الطريقة المناسبة"
   },
   {
    "en": "Why",
    "ar": "السبب"
   }
  ],
  "rows": [
   [
    {
     "en": "Protecting a laptop disk",
     "ar": "حماية قرص حاسوب محمول"
    },
    null,
    null
   ],
   [
    {
     "en": "Storing user passwords",
     "ar": "تخزين كلمات مرور المستخدمين"
    },
    null,
    null
   ],
   [
    {
     "en": "Sending an image inside an email message",
     "ar": "إرسال صورة داخل رسالة بريد"
    },
    null,
    null
   ],
   [
    {
     "en": "Checking that a downloaded file was not changed",
     "ar": "التأكد من أن ملفاً محمّلاً لم يتغير"
    },
    null,
    null
   ],
   [
    {
     "en": "Sending citizen data to a partner",
     "ar": "إرسال بيانات المواطنين إلى شريك"
    },
    null,
    null
   ],
   [
    {
     "en": "Protecting an off-site backup",
     "ar": "حماية نسخة احتياطية خارج الموقع"
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Where have you seen “it’s encrypted” used without proof?",
    "ar": "أين سمعت عبارة «إنه مشفّر» دون دليل؟"
   }
  ],
  "lab": "/labs/ctf/crypto-weak-key"
 },
 {
  "id": "3.4",
  "day": 3,
  "title": {
   "en": "Access Control Review",
   "ar": "مراجعة ضوابط الوصول"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Apply least privilege to eight Long Ling accounts.",
   "ar": "تطبيق أقل صلاحية على ثمانية حسابات في هيئة لونج لينج."
  },
  "material": null,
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
  ],
  "columns": [
   {
    "en": "Account and facts",
    "ar": "الحساب والحقائق"
   },
   {
    "en": "Decision",
    "ar": "القرار"
   },
   {
    "en": "Rule and reason",
    "ar": "القاعدة والسبب"
   }
  ],
  "rows": [
   [
    {
     "en": "Salma, HR officer: read and write on HR system.",
     "ar": "سلمى، موظفة موارد بشرية: قراءة وكتابة على نظام الموارد البشرية."
    },
    null,
    null
   ],
   [
    {
     "en": "Khaled left in June: directory account active, email forwards outside.",
     "ar": "خالد غادر في يونيو: حسابه نشط وبريده يُحوَّل إلى الخارج."
    },
    null,
    null
   ],
   [
    {
     "en": "“admin” account shared by four IT staff.",
     "ar": "حساب «admin» يستخدمه أربعة من موظفي التقنية."
    },
    null,
    null
   ],
   [
    {
     "en": "Noura moved from Finance to Legal: still approves payments.",
     "ar": "نورة انتقلت من المالية إلى القانونية: ما زالت تعتمد المدفوعات."
    },
    null,
    null
   ],
   [
    {
     "en": "Backup service account: domain administrator, runs nightly.",
     "ar": "حساب خدمة النسخ: مسؤول نطاق ويعمل كل ليلة."
    },
    null,
    null
   ],
   [
    {
     "en": "Finance clerk creates suppliers and approves their payments.",
     "ar": "كاتب مالي ينشئ المورّدين ويعتمد دفعاتهم."
    },
    null,
    null
   ],
   [
    {
     "en": "Contractor VPN: project ends in two months, access to one server.",
     "ar": "اتصال متعاقد عن بُعد: ينتهي مشروعه بعد شهرين ويصل إلى خادم واحد."
    },
    null,
    null
   ],
   [
    {
     "en": "Director general: read access to every shared folder.",
     "ar": "المدير العام: قراءة كل المجلدات المشتركة."
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which decision needs a technical check before you act?",
    "ar": "أي قرار يحتاج إلى فحص تقني قبل التنفيذ؟"
   },
   {
    "en": "Who should sign off this review each quarter?",
    "ar": "من يعتمد هذه المراجعة كل ربع سنة؟"
   }
  ],
  "lab": "/labs/digital-asset-protection/access-review"
 },
 {
  "id": "3.5",
  "day": 3,
  "title": {
   "en": "Lab: Phishing Hunter",
   "ar": "مختبر: صائد التصيّد"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Investigate a suspicious email and choose a response that really removes the attacker.",
   "ar": "التحقيق في رسالة مشبوهة واختيار استجابة تُخرج المهاجم فعلياً."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in and open Phishing Hunter.",
    "ar": "سجّل الدخول وافتح مختبر صائد التصيّد."
   },
   {
    "en": "Check sender, reply-to, link destination, headers and sign-in log.",
    "ar": "افحص المرسل وعنوان الرد ووجهة الرابط والترويسات وسجل الدخول."
   },
   {
    "en": "Record at least five pieces of evidence, including one that looks reassuring but is not.",
    "ar": "سجّل خمسة أدلة على الأقل، أحدها يبدو مطمئناً وهو ليس كذلك."
   },
   {
    "en": "Decide the exposure level and select response actions.",
    "ar": "حدد مستوى التعرض واختر إجراءات الاستجابة."
   }
  ],
  "columns": [
   {
    "en": "Evidence",
    "ar": "الدليل"
   },
   {
    "en": "What it shows",
    "ar": "ماذا يعني"
   },
   {
    "en": "Suspicious?",
    "ar": "مشبوه؟"
   }
  ],
  "rows": [
   [
    null,
    null,
    null
   ],
   [
    null,
    null,
    null
   ],
   [
    null,
    null,
    null
   ],
   [
    null,
    null,
    null
   ],
   [
    null,
    null,
    null
   ],
   [
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "What would have happened if the team had only deleted the email?",
    "ar": "ماذا كان سيحدث لو اكتفى الفريق بحذف الرسالة؟"
   }
  ],
  "lab": "/challenge/first-defender"
 },
 {
  "id": "4.1",
  "day": 4,
  "title": {
   "en": "Classify the event",
   "ar": "تصنيف الحدث"
  },
  "kind": {
   "en": "Pairs",
   "ar": "عمل ثنائي"
  },
  "duration": {
   "en": "15 min",
   "ar": "15 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Give each event a severity and decide who must know.",
   "ar": "تحديد خطورة كل حدث ومن يجب أن يعلم به."
  },
  "material": null,
  "steps": [
   {
    "en": "Use the severity table in this chapter.",
    "ar": "استخدم جدول الخطورة في هذا الفصل."
   },
   {
    "en": "Write SEV 1, 2, 3 or 4.",
    "ar": "اكتب الدرجة 1 أو 2 أو 3 أو 4."
   },
   {
    "en": "Name the first person to inform.",
    "ar": "حدد أول شخص يجب إبلاغه."
   }
  ],
  "columns": [
   {
    "en": "Event",
    "ar": "الحدث"
   },
   {
    "en": "Severity",
    "ar": "الخطورة"
   },
   {
    "en": "Inform first",
    "ar": "يُبلَّغ أولاً"
   }
  ],
  "rows": [
   [
    {
     "en": "Files on three shared drives are being encrypted",
     "ar": "ملفات ثلاثة مجلدات مشتركة يجري تشفيرها"
    },
    null,
    null
   ],
   [
    {
     "en": "One staff member reported a phishing email and did not click",
     "ar": "أبلغ موظف عن رسالة تصيّد ولم يضغط على الرابط"
    },
    null,
    null
   ],
   [
    {
     "en": "An encrypted finance laptop was lost at an airport",
     "ar": "فُقد حاسوب مالية مشفّر في مطار"
    },
    null,
    null
   ],
   [
    {
     "en": "The portal is slow; traffic is five times higher than normal",
     "ar": "البوابة بطيئة والحركة خمسة أضعاف المعتاد"
    },
    null,
    null
   ],
   [
    {
     "en": "An admin account signed in from two countries within an hour",
     "ar": "دخل حساب مسؤول من بلدين خلال ساعة"
    },
    null,
    null
   ],
   [
    {
     "en": "Antivirus blocked a known virus on one computer",
     "ar": "منع مضاد الفيروسات فيروساً معروفاً على جهاز واحد"
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which event could move up a level within an hour?",
    "ar": "أي حدث قد ترتفع درجته خلال ساعة؟"
   }
  ],
  "lab": null
 },
 {
  "id": "4.2",
  "day": 4,
  "title": {
   "en": "Lab: SOC Night Shift",
   "ar": "مختبر: مناوبة SOC الليلية"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Triage five alerts and escalate only the real attacks.",
   "ar": "فرز خمسة تنبيهات وتصعيد الهجمات الحقيقية فقط."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in and open SOC Night Shift.",
    "ar": "سجّل الدخول وافتح مختبر مناوبة SOC الليلية."
   },
   {
    "en": "Read all alerts first and rank them by possible impact.",
    "ar": "اقرأ كل التنبيهات أولاً ورتبها حسب الأثر المحتمل."
   },
   {
    "en": "Use seven investigation steps.",
    "ar": "استخدم سبع خطوات تحقيق."
   },
   {
    "en": "Choose Escalate, Monitor or Close and record the deciding evidence.",
    "ar": "اختر تصعيد أو مراقبة أو إغلاق وسجّل الدليل الحاسم."
   }
  ],
  "columns": [
   {
    "en": "Alert",
    "ar": "التنبيه"
   },
   {
    "en": "Evidence checked",
    "ar": "الأدلة المفحوصة"
   },
   {
    "en": "Decision",
    "ar": "القرار"
   },
   {
    "en": "Result",
    "ar": "النتيجة"
   }
  ],
  "rows": [
   [
    {
     "en": "Impossible travel on a finance account",
     "ar": "سفر مستحيل لحساب مالي"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Encoded PowerShell on a workstation",
     "ar": "أمر PowerShell مشفّر الشكل على جهاز"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "New domain admin at 2:47 AM",
     "ar": "مسؤول نطاق جديد في 2:47 صباحاً"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Outbound transfer from the customer database",
     "ar": "نقل صادر من قاعدة بيانات العملاء"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Malicious test file blocked",
     "ar": "حظر ملف اختبار ضار"
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which single piece of evidence changed your decision?",
    "ar": "أي دليل واحد غيّر قرارك؟"
   }
  ],
  "lab": "/challenge/soc-night-shift"
 },
 {
  "id": "4.3",
  "day": 4,
  "title": {
   "en": "Lab: Suspicious Log",
   "ar": "مختبر: السجل المشبوه"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "20 min",
   "ar": "20 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Find the odd log line, decode it and document the evidence properly.",
   "ar": "العثور على السطر الغريب وفك ترميزه وتوثيق الدليل بشكل صحيح."
  },
  "material": null,
  "steps": [
   {
    "en": "Log in and open the CTF challenge Suspicious Log.",
    "ar": "سجّل الدخول وافتح تحدي «السجل المشبوه»."
   },
   {
    "en": "Find the request that does not match the pattern and note its IP address.",
    "ar": "ابحث عن الطلب المخالف للنمط ودوّن عنوان IP."
   },
   {
    "en": "Decode the hidden value and submit the flag.",
    "ar": "فك ترميز القيمة المخفية وأرسل العلم."
   },
   {
    "en": "Complete the evidence record below as if this were real.",
    "ar": "استكمل سجل الأدلة أدناه كما لو كان الحادث حقيقياً."
   }
  ],
  "columns": [
   {
    "en": "Field",
    "ar": "الحقل"
   },
   {
    "en": "Your entry",
    "ar": "إجابتك"
   }
  ],
  "rows": [
   [
    {
     "en": "Evidence item and description",
     "ar": "الدليل ووصفه"
    },
    null
   ],
   [
    {
     "en": "Collected by, date and time",
     "ar": "جمعه، والتاريخ والوقت"
    },
    null
   ],
   [
    {
     "en": "Source system and location",
     "ar": "النظام المصدر والموقع"
    },
    null
   ],
   [
    {
     "en": "Hash value recorded? (yes / method)",
     "ar": "هل سُجلت البصمة الرقمية؟ (نعم / الطريقة)"
    },
    null
   ],
   [
    {
     "en": "Handed to, date and signature",
     "ar": "سُلّم إلى، والتاريخ والتوقيع"
    },
    null
   ],
   [
    {
     "en": "Where the original is stored",
     "ar": "مكان حفظ الأصل"
    },
    null
   ]
  ],
  "discuss": [
   {
    "en": "What would a court or auditor ask about your evidence?",
    "ar": "ماذا ستسأل المحكمة أو المدقق عن دليلك؟"
   }
  ],
  "lab": "/labs/ctf/forensics-suspicious-log"
 },
 {
  "id": "4.4",
  "day": 4,
  "title": {
   "en": "Ransomware Tabletop and Response Checklist",
   "ar": "محاكاة الفدية وقائمة الاستجابة"
  },
  "kind": {
   "en": "Team simulation",
   "ar": "محاكاة جماعية"
  },
  "duration": {
   "en": "45 min",
   "ar": "45 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Lead Long Ling through a ransomware attack with four timed injects.",
   "ar": "قيادة هيئة لونج لينج خلال هجوم فدية بأربعة أحداث موقوتة."
  },
  "material": null,
  "steps": [
   {
    "en": "Assign the five roles. The Commander speaks for the team.",
    "ar": "وزعوا الأدوار الخمسة، ويتحدث القائد باسم المجموعة."
   },
   {
    "en": "For each inject decide actions, who does them and what you will tell others.",
    "ar": "حددوا لكل حدث الإجراءات ومن ينفذها وما ستقولونه للآخرين."
   },
   {
    "en": "Log every decision with time, name and reason.",
    "ar": "سجلوا كل قرار مع الوقت والاسم والسبب."
   },
   {
    "en": "Tick the checklist only when the action was really decided.",
    "ar": "ضعوا علامة في القائمة فقط عندما يُتخذ القرار فعلاً."
   }
  ],
  "columns": [
   {
    "en": "Response checklist",
    "ar": "قائمة الاستجابة"
   },
   {
    "en": "Done ✓",
    "ar": "تم ✓"
   },
   {
    "en": "Who",
    "ar": "من"
   },
   {
    "en": "Time",
    "ar": "الوقت"
   }
  ],
  "rows": [
   [
    {
     "en": "Incident declared; severity and Commander named",
     "ar": "إعلان الحادث وتحديد الخطورة والقائد"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Affected machines isolated from the network, not powered off",
     "ar": "عزل الأجهزة المصابة عن الشبكة دون إطفائها"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Incident log started",
     "ar": "بدء سجل الحادث"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Memory and logs preserved before cleaning",
     "ar": "حفظ الذاكرة والسجلات قبل التنظيف"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Backup server checked and disconnected from the network",
     "ar": "فحص خادم النسخ وفصله عن الشبكة"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Admin passwords reset and sessions revoked",
     "ar": "إعادة تعيين كلمات مرور المسؤولين وإلغاء الجلسات"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Legal, insurer and authority contacts informed",
     "ar": "إبلاغ الشؤون القانونية والتأمين والجهات المختصة"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Ransom decision taken by management with reasons recorded",
     "ar": "قرار الفدية من الإدارة مع توثيق الأسباب"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Entry point found and closed before restoring",
     "ar": "تحديد نقطة الدخول وإغلاقها قبل الاستعادة"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "Restore order agreed: identity first, then database and portal",
     "ar": "الاتفاق على ترتيب الاستعادة: الهوية أولاً ثم القاعدة والبوابة"
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which decision waited too long, and what information was missing?",
    "ar": "أي قرار تأخر؟ وما المعلومة الناقصة؟"
   },
   {
    "en": "Did your log let an outsider understand what happened?",
    "ar": "هل يستطيع شخص من الخارج فهم ما حدث من سجلكم؟"
   }
  ],
  "lab": "/for-organizations/tabletop-exercise"
 },
 {
  "id": "4.5",
  "day": 4,
  "title": {
   "en": "Incident Report and Holding Statement",
   "ar": "تقرير الحادث والبيان الأولي"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Turn your incident log into a factual report and a short public message.",
   "ar": "تحويل سجل الحادث إلى تقرير وقائعي ورسالة عامة قصيرة."
  },
  "material": null,
  "steps": [
   {
    "en": "Complete each field from your log. Write “unknown” where facts are missing.",
    "ar": "استكملوا كل حقل من السجل، واكتبوا «غير معروف» عند غياب الحقائق."
   },
   {
    "en": "Write a holding statement of 60 words or fewer.",
    "ar": "اكتبوا بياناً أولياً من 60 كلمة أو أقل."
   },
   {
    "en": "Choose one spokesperson for the journalist.",
    "ar": "اختاروا متحدثاً واحداً للرد على الصحفي."
   }
  ],
  "columns": [
   {
    "en": "Report field",
    "ar": "حقل التقرير"
   },
   {
    "en": "Entry",
    "ar": "الإدخال"
   }
  ],
  "rows": [
   [
    {
     "en": "Incident title, severity, date and time detected",
     "ar": "عنوان الحادث وخطورته وتاريخ ووقت اكتشافه"
    },
    null
   ],
   [
    {
     "en": "Reported by; Incident Commander",
     "ar": "المبلّغ؛ قائد الحادث"
    },
    null
   ],
   [
    {
     "en": "Systems and data affected",
     "ar": "الأنظمة والبيانات المتأثرة"
    },
    null
   ],
   [
    {
     "en": "Timeline of key events and decisions",
     "ar": "التسلسل الزمني للأحداث والقرارات"
    },
    null
   ],
   [
    {
     "en": "Containment and evidence preserved",
     "ar": "إجراءات الاحتواء والأدلة المحفوظة"
    },
    null
   ],
   [
    {
     "en": "Root cause (known / suspected / unknown)",
     "ar": "السبب الجذري (معروف / مشتبه به / غير معروف)"
    },
    null
   ],
   [
    {
     "en": "People and authorities informed",
     "ar": "الأشخاص والجهات التي أُبلغت"
    },
    null
   ],
   [
    {
     "en": "Next steps, owner and date",
     "ar": "الخطوات التالية والمالك والتاريخ"
    },
    null
   ],
   [
    {
     "en": "Holding statement (60 words)",
     "ar": "البيان الأولي (60 كلمة)"
    },
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which sentence were you tempted to write that you could not prove?",
    "ar": "أي جملة أردتم كتابتها ولم تستطيعوا إثباتها؟"
   }
  ],
  "lab": null
 },
 {
  "id": "5.1",
  "day": 5,
  "title": {
   "en": "Business Impact Analysis",
   "ar": "تحليل أثر الأعمال"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "30 min",
   "ar": "30 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Rank six Long Ling services by how long they can stop.",
   "ar": "ترتيب ست خدمات في هيئة لونج لينج حسب المدة التي يمكن أن تتوقف فيها."
  },
  "material": null,
  "steps": [
   {
    "en": "Describe the harm after 4 hours, 1 day and 3 days.",
    "ar": "صفوا الضرر بعد 4 ساعات ويوم وثلاثة أيام."
   },
   {
    "en": "Agree on the maximum tolerable downtime (MTD).",
    "ar": "اتفقوا على أقصى مدة توقف محتملة (MTD)."
   },
   {
    "en": "Set RTO below MTD, and set RPO from how much data can be re-entered.",
    "ar": "حددوا RTO أقل من MTD، وحددوا RPO حسب كمية البيانات التي يمكن إعادة إدخالها."
   },
   {
    "en": "List what each service depends on, and a manual workaround.",
    "ar": "اكتبوا اعتماديات كل خدمة وبديلها اليدوي."
   }
  ],
  "columns": [
   {
    "en": "Service",
    "ar": "الخدمة"
   },
   {
    "en": "Harm: 4 h / 1 day / 3 days",
    "ar": "الضرر: 4 س / يوم / 3 أيام"
   },
   {
    "en": "MTD",
    "ar": "MTD"
   },
   {
    "en": "RTO",
    "ar": "RTO"
   },
   {
    "en": "RPO",
    "ar": "RPO"
   },
   {
    "en": "Depends on",
    "ar": "يعتمد على"
   },
   {
    "en": "Workaround",
    "ar": "البديل"
   }
  ],
  "rows": [
   [
    {
     "en": "Sign-in (identity)",
     "ar": "تسجيل الدخول (الهوية)"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Customer database",
     "ar": "قاعدة بيانات العملاء"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Licence renewal portal",
     "ar": "بوابة تجديد التراخيص"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Payroll (last week of month)",
     "ar": "الرواتب (آخر أسبوع في الشهر)"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Email",
     "ar": "البريد الإلكتروني"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Public website",
     "ar": "الموقع العام"
    },
    null,
    null,
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which service was less critical than its owner believed?",
    "ar": "أي خدمة كانت أقل أهمية مما يظن مالكها؟"
   }
  ],
  "lab": null
 },
 {
  "id": "5.2",
  "day": 5,
  "title": {
   "en": "RTO/RPO Worksheet",
   "ar": "ورقة حساب RTO وRPO"
  },
  "kind": {
   "en": "Individual",
   "ar": "عمل فردي"
  },
  "duration": {
   "en": "15 min",
   "ar": "15 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Test a backup design against its targets.",
   "ar": "اختبار تصميم النسخ الاحتياطي مقابل أهدافه."
  },
  "material": null,
  "steps": [
   {
    "en": "Solve the five problems alone. Show the calculation.",
    "ar": "حل المسائل الخمس منفرداً مع إظهار الحساب."
   },
   {
    "en": "Write “met” or “not met” where a target is given.",
    "ar": "اكتب «تحقق» أو «لم يتحقق» عند وجود هدف."
   },
   {
    "en": "Explain problem 1 in one sentence without technical words.",
    "ar": "اشرح المسألة 1 في جملة واحدة دون كلمات تقنية."
   }
  ],
  "columns": [
   {
    "en": "Problem",
    "ar": "المسألة"
   },
   {
    "en": "Calculation",
    "ar": "الحساب"
   },
   {
    "en": "Result",
    "ar": "النتيجة"
   }
  ],
  "rows": [
   [
    {
     "en": "1. Backup runs nightly at 23:00. Failure at 16:00. How many hours of data are lost? RPO is 1 hour.",
     "ar": "1. تعمل النسخة كل ليلة في 23:00 وحدث العطل في 16:00. كم ساعة من البيانات تُفقد؟ قيمة RPO ساعة واحدة."
    },
    null,
    null
   ],
   [
    {
     "en": "2. Restore 3,000 GB at 500 GB per hour, plus 2 h preparation and 1 h testing. RTO is 12 hours.",
     "ar": "2. استعادة 3,000 جيجابايت بسرعة 500 في الساعة، مع ساعتي تجهيز وساعة اختبار. قيمة RTO هي 12 ساعة."
    },
    null,
    null
   ],
   [
    {
     "en": "3. MTD is 24 h and RTO is 12 h. How many hours remain for checking and catching up?",
     "ar": "3. قيمة MTD هي 24 ساعة وRTO هي 12 ساعة. كم ساعة تبقى للتحقق وتعويض العمل المتأخر؟"
    },
    null,
    null
   ],
   [
    {
     "en": "4. Long Ling has the live data and one backup on a server in the same rack. Does it meet 3-2-1?",
     "ar": "4. لدى الهيئة البيانات الأصلية ونسخة واحدة على خادم في الخزانة نفسها. هل تحقق قاعدة ‎3-2-1‎؟"
    },
    null,
    null
   ],
   [
    {
     "en": "5. Choose the cheapest option meeting RPO 1 h and RTO 12 h. A: nightly, RPO 24 h, RTO 24 h, 4,000. B: hourly copies and standby server, RPO 1 h, RTO 4 h, 19,000. C: live second site, RPO near 0, RTO 15 min, 60,000.",
     "ar": "5. اختر أرخص خيار يحقق RPO ساعة وRTO ‏12 ساعة. أ: نسخة ليلية، RPO ‏24 س، RTO ‏24 س، 4,000. ب: نسخ كل ساعة وخادم احتياطي، RPO ساعة، RTO ‏4 س، 19,000. ج: موقع ثانٍ حي، RPO قرابة صفر، RTO ‏15 دقيقة، 60,000."
    },
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which number would you ask for first in your own organisation?",
    "ar": "أي رقم ستسأل عنه أولاً في مؤسستك؟"
   }
  ],
  "lab": null
 },
 {
  "id": "5.3",
  "day": 5,
  "title": {
   "en": "Recovery Commander and Disaster Recovery Plan",
   "ar": "قائد التعافي وخطة التعافي من الكوارث"
  },
  "kind": {
   "en": "Lab, in pairs",
   "ar": "مختبر، عمل ثنائي"
  },
  "duration": {
   "en": "20 min",
   "ar": "20 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Restore seven services with two crews and meet every RTO.",
   "ar": "استعادة سبع خدمات بفريقين وتحقيق كل قيم RTO."
  },
  "material": null,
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
  ],
  "columns": [
   {
    "en": "Task (duration · needs · RTO)",
    "ar": "المهمة (المدة · تحتاج · RTO)"
   },
   {
    "en": "Order",
    "ar": "الترتيب"
   },
   {
    "en": "Crew",
    "ar": "الفريق"
   },
   {
    "en": "Start–finish",
    "ar": "البدء–الانتهاء"
   },
   {
    "en": "In charge / check / test date",
    "ar": "المسؤول / التحقق / الاختبار"
   }
  ],
  "rows": [
   [
    {
     "en": "Clean network zone (2 h · nothing · 2 h)",
     "ar": "منطقة شبكة نظيفة (2 س · لا شيء · 2 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Identity directory (3 h · network · 6 h)",
     "ar": "دليل الهوية (3 س · الشبكة · 6 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Customer database (5 h · identity · 12 h)",
     "ar": "قاعدة بيانات العملاء (5 س · الهوية · 12 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Licence portal (3 h · database · 16 h)",
     "ar": "بوابة التراخيص (3 س · القاعدة · 16 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Payroll (4 h · identity · 20 h)",
     "ar": "الرواتب (4 س · الهوية · 20 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Email (3 h · identity · 24 h)",
     "ar": "البريد (3 س · الهوية · 24 س)"
    },
    null,
    null,
    null,
    null
   ],
   [
    {
     "en": "Public website (1 h · network · 48 h)",
     "ar": "الموقع العام (1 س · الشبكة · 48 س)"
    },
    null,
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Who should have the authority to change the restore order during a crisis?",
    "ar": "من يملك صلاحية تغيير ترتيب الاستعادة أثناء الأزمة؟"
   }
  ],
  "lab": "/labs/digital-asset-protection/recovery-commander"
 },
 {
  "id": "5.4",
  "day": 5,
  "title": {
   "en": "Final Challenge: Operation Safe Harbour",
   "ar": "التحدي النهائي: عملية الملاذ الآمن"
  },
  "kind": {
   "en": "Team simulation",
   "ar": "محاكاة جماعية"
  },
  "duration": {
   "en": "50 min",
   "ar": "50 دقيقة"
  },
  "points": 200,
  "goal": {
   "en": "Use all five days to lead Long Ling through one combined crisis.",
   "ar": "استخدام معارف الأيام الخمسة لقيادة الهيئة خلال أزمة مركبة واحدة."
  },
  "material": {
   "en": "BRIEFING. It is Tuesday, 27 of the month, 06:50. A contractor’s remote account signed in at 03:10 from an unknown country. At 05:30 the cooling system in room 204 failed and two servers shut down. At 06:40 the portal began showing other people’s renewal data to some users. Payroll must be sent to the bank by 15:00 tomorrow. The last full backup finished yesterday at 23:00; the offline copy is from Sunday. A minister visits the main counter at 11:00. You do not know whether these events are connected.",
   "ar": "الإحاطة. الثلاثاء 27 من الشهر، الساعة 06:50. سُجّل دخول حساب متعاقد عن بُعد في 03:10 من بلد غير معروف. في 05:30 تعطل التبريد في الغرفة 204 وانطفأ خادمان. في 06:40 بدأت البوابة تعرض لبعض المستخدمين بيانات تجديد تخص غيرهم. يجب إرسال الرواتب إلى البنك قبل 15:00 غداً. اكتملت آخر نسخة كاملة أمس في 23:00، والنسخة المنفصلة من يوم الأحد. يزور وزير الصالة الرئيسية في 11:00. ولا تعرفون هل هذه الأحداث مترابطة."
  },
  "steps": [
   {
    "en": "Open one phase card at a time, when the trainer says so.",
    "ar": "افتحوا بطاقة مرحلة واحدة في كل مرة عند إشارة المدرب."
   },
   {
    "en": "Answer in the table: decision, owner and reason.",
    "ar": "أجيبوا في الجدول: القرار والمالك والسبب."
   },
   {
    "en": "Reuse your inventory, risk register and incident log as evidence.",
    "ar": "استخدموا سجل الأصول وسجل المخاطر وسجل الحادث كأدلة."
   },
   {
    "en": "Finish with a one-page decision sheet for the director general.",
    "ar": "اختموا بورقة قرار من صفحة واحدة للمدير العام."
   }
  ],
  "columns": [
   {
    "en": "Phase and question",
    "ar": "المرحلة والسؤال"
   },
   {
    "en": "Decision",
    "ar": "القرار"
   },
   {
    "en": "Owner",
    "ar": "المالك"
   },
   {
    "en": "Reason / evidence",
    "ar": "السبب / الدليل"
   }
  ],
  "rows": [
   [
    {
     "en": "A. Assets: which assets are affected, and which hold Restricted data?",
     "ar": "أ. الأصول: ما الأصول المتأثرة؟ وأيها يحوي بيانات مقيّدة؟"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "B. Risk: rank three risks for the next 24 hours and choose a treatment.",
     "ar": "ب. المخاطر: رتبوا ثلاثة مخاطر للساعات الـ24 القادمة واختاروا المعالجة."
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "C. Access and network: which accounts and connections do you stop?",
     "ar": "ج. الوصول والشبكة: أي حسابات واتصالات توقفون؟"
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "D. Incident: severity, containment, evidence and first public message.",
     "ar": "د. الحادث: الخطورة والاحتواء والأدلة والرسالة العامة الأولى."
    },
    null,
    null,
    null
   ],
   [
    {
     "en": "E. Recovery: restore order, minimum service at counters, payroll plan.",
     "ar": "هـ. التعافي: ترتيب الاستعادة والحد الأدنى من الخدمة في الصالات وخطة الرواتب."
    },
    null,
    null,
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which earlier exercise helped you most today?",
    "ar": "أي تمرين سابق ساعدكم أكثر اليوم؟"
   },
   {
    "en": "What did you assume that you never checked?",
    "ar": "ما الذي افترضتموه ولم تتحققوا منه؟"
   }
  ],
  "lab": null
 },
 {
  "id": "5.5",
  "day": 5,
  "title": {
   "en": "Executive Decision Presentation",
   "ar": "عرض القرار التنفيذي"
  },
  "kind": {
   "en": "Team exercise",
   "ar": "تمرين جماعي"
  },
  "duration": {
   "en": "25 min",
   "ar": "25 دقيقة"
  },
  "points": 100,
  "goal": {
   "en": "Win approval for your recovery decision in four minutes.",
   "ar": "الحصول على الموافقة على قرار التعافي في أربع دقائق."
  },
  "material": null,
  "steps": [
   {
    "en": "State the decision you need in the first 20 seconds.",
    "ar": "اذكروا القرار المطلوب في أول 20 ثانية."
   },
   {
    "en": "Explain citizen impact, cost and what you will not do.",
    "ar": "وضّحوا الأثر على المواطنين والتكلفة وما لن تفعلوه."
   },
   {
    "en": "Answer one question from the board.",
    "ar": "أجيبوا عن سؤال واحد من المجلس."
   },
   {
    "en": "Write one strength for the next team.",
    "ar": "اكتبوا نقطة قوة للمجموعة التالية."
   }
  ],
  "columns": [
   {
    "en": "Part",
    "ar": "الجزء"
   },
   {
    "en": "Our message",
    "ar": "رسالتنا"
   }
  ],
  "rows": [
   [
    {
     "en": "Decision we need now",
     "ar": "القرار المطلوب الآن"
    },
    null
   ],
   [
    {
     "en": "Impact on citizens and staff",
     "ar": "الأثر على المواطنين والموظفين"
    },
    null
   ],
   [
    {
     "en": "Three actions, owners and times",
     "ar": "ثلاثة إجراءات ومالكوها وأوقاتها"
    },
    null
   ],
   [
    {
     "en": "Cost and accepted risk",
     "ar": "التكلفة والخطر المقبول"
    },
    null
   ],
   [
    {
     "en": "Next update",
     "ar": "التحديث القادم"
    },
    null
   ]
  ],
  "discuss": [
   {
    "en": "Which team’s first sentence do you still remember?",
    "ar": "الجملة الأولى لأي مجموعة ما زلت تتذكرها؟"
   }
  ],
  "lab": null
 }
];
export { exerciseSlug };
export const findExercise = (slug: string) => EXERCISES.find((e) => exerciseSlug(e.id) === slug);
