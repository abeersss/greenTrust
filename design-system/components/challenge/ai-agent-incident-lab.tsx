"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/lib/i18n/navigation";
import { pick, type Bilingual } from "@/lib/challenges/bilingual";
import { trackEvent } from "@/lib/analytics/track";
import type { AppLocale } from "@/lib/i18n/config";
import {
  Bot,
  CheckCircle2,
  Clock,
  EyeOff,
  FileSpreadsheet,
  Link2,
  Mail,
  Printer,
  RotateCcw,
  Send,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

/**
 * AI Agent Incident Lab: an original CyberAbeer tabletop simulation.
 * Everything here is built-in and fictional: no uploads, no live
 * accounts, no network calls, and no AI API. Progress lives only in
 * React state, so a refresh starts a fresh exercise.
 */

type Step = "intro" | "d1" | "d2" | "d3" | "summary";
type Verdict = "best" | "acceptable" | "weak";
type FindingClass = "confirmed" | "unknown" | "unsupported";

interface TimelineEvent {
  id: string;
  time: string;
  icon: React.ReactNode;
  title: Bilingual;
  detail: Bilingual;
  source: Bilingual;
  gap?: boolean;
}

const COPY = {
  kicker: { en: "Tabletop exercise, about 5 minutes", ar: "تمرين طاولة، نحو 5 دقائق" },
  title: { en: "AI Agent Incident Lab", ar: "مختبر حادثة وكيل الذكاء الاصطناعي" },
  intro: {
    en: "For security, data governance, and audit teams. A procurement employee asked an AI agent to email a supplier a summary. The agent sent a link to a spreadsheet that holds other suppliers' confidential prices. Review the evidence, then make three decisions. You get feedback after each one and a printable incident summary at the end.",
    ar: "لفرق الأمن وحوكمة البيانات والتدقيق. طلبت موظفة مشتريات من وكيل ذكاء اصطناعي أن يرسل إلى أحد الموردين ملخصًا بالبريد الإلكتروني. فأرسل الوكيل رابطًا إلى جدول بيانات يحتوي على أسعار سرية لموردين آخرين. راجع الأدلة ثم اتخذ ثلاثة قرارات. ستحصل على تعليق فوري بعد كل قرار، وعلى ملخص حادثة قابل للطباعة في النهاية.",
  },
  fictionalNote: {
    en: "All people, companies, files, and addresses in this exercise are fictional. It runs entirely in your browser with built-in data: nothing is uploaded, no accounts are used, and no AI service is called.",
    ar: "جميع الأشخاص والشركات والملفات والعناوين في هذا التمرين وهمية. يعمل التمرين بالكامل داخل متصفحك ببيانات مدمجة: لا يُرفع أي شيء، ولا تُستخدم حسابات حقيقية، ولا يُستدعى أي نظام ذكاء اصطناعي.",
  },
  start: { en: "Start the exercise", ar: "ابدأ التمرين" },
  timelineHeading: { en: "Incident timeline", ar: "الخط الزمني للحادثة" },
  timelineHint: {
    en: "Times are from the fictional company's logs. Read the evidence source on each line.",
    ar: "الأوقات مأخوذة من سجلات الشركة الوهمية. اقرأ مصدر الدليل في كل سطر.",
  },
  sourceLabel: { en: "Evidence source", ar: "مصدر الدليل" },
  gapBadge: { en: "Evidence gap", ar: "فجوة في الأدلة" },
  confirmedBadge: { en: "Logged", ar: "موثّق" },
  decisionOf: { en: "Decision", ar: "القرار" },
  of: { en: "of", ar: "من" },
  lockIn: { en: "Lock in my decision", ar: "اعتمد قراري" },
  next: { en: "Next decision", ar: "القرار التالي" },
  seeSummary: { en: "See the incident summary", ar: "عرض ملخص الحادثة" },
  feedback: { en: "Feedback", ar: "التعليق" },
  best: { en: "Best first move", ar: "أفضل خطوة أولى" },
  acceptable: { en: "Reasonable, but not first", ar: "معقول، لكنه ليس الأول" },
  weak: { en: "Risky choice", ar: "خيار محفوف بالمخاطر" },
  d1Title: { en: "Decision 1: What should the team do first to contain the exposure?", ar: "القرار 1: ما أول ما ينبغي أن يفعله الفريق لاحتواء التعرض؟" },
  d1Hint: { en: "Choose one action.", ar: "اختر إجراءً واحدًا." },
  d2Title: { en: "Decision 2: Which records should the team preserve or request?", ar: "القرار 2: ما السجلات التي ينبغي للفريق حفظها أو طلبها؟" },
  d2Hint: {
    en: "Select every record that is proportionate and useful. Over-collecting has a cost too.",
    ar: "اختر كل سجل يكون متناسبًا ومفيدًا. فالإفراط في الجمع له كلفته أيضًا.",
  },
  d3Title: { en: "Decision 3: Which findings are confirmed, and which still need investigation?", ar: "القرار 3: ما النتائج المؤكدة، وما الذي ما زال يحتاج إلى تحقيق؟" },
  d3Hint: { en: "Classify each statement using only the evidence you have.", ar: "صنّف كل عبارة بالاعتماد على الأدلة المتوفرة لديك فقط." },
  classConfirmed: { en: "Confirmed", ar: "مؤكد" },
  classUnknown: { en: "Needs investigation", ar: "يحتاج إلى تحقيق" },
  classUnsupported: { en: "Not supported by the evidence", ar: "غير مدعوم بالأدلة" },
  yourAnswer: { en: "Your answer", ar: "إجابتك" },
  correctAnswer: { en: "Best answer", ar: "الإجابة الأفضل" },
  selectedOk: { en: "Good pick", ar: "اختيار جيد" },
  missed: { en: "Missed", ar: "فات الفريق" },
  tooBroad: { en: "Too broad or intrusive", ar: "واسع أو متطفل أكثر من اللازم" },
  summaryHeading: { en: "Incident summary", ar: "ملخص الحادثة" },
  summarySub: { en: "Training simulation, fictional data", ar: "محاكاة تدريبية، بيانات وهمية" },
  generatedOn: { en: "Generated", ar: "أُنشئ في" },
  confirmedFacts: { en: "Confirmed facts", ar: "الحقائق المؤكدة" },
  unknowns: { en: "Unknowns and open questions", ar: "المجاهيل والأسئلة المفتوحة" },
  actionsTaken: { en: "Actions taken in this exercise", ar: "الإجراءات المتخذة في هذا التمرين" },
  followUps: { en: "Follow-up owners", ar: "المسؤولون عن المتابعة" },
  owner: { en: "Owner", ar: "المسؤول" },
  action: { en: "Action", ar: "الإجراء" },
  status: { en: "Status", ar: "الحالة" },
  done: { en: "Done in exercise", ar: "تم في التمرين" },
  open: { en: "Open", ar: "مفتوح" },
  scoreLine: { en: "Decision quality", ar: "جودة القرارات" },
  printBtn: { en: "Print or save as PDF", ar: "طباعة أو حفظ بصيغة PDF" },
  restartBtn: { en: "Restart and replay", ar: "إعادة التمرين من البداية" },
  compareHeading: { en: "Compare your runs", ar: "قارن بين محاولاتك" },
  compareHint: {
    en: "Runs are kept only while this page stays open. Replay with a different team to compare decisions.",
    ar: "تُحفظ المحاولات فقط ما دامت هذه الصفحة مفتوحة. أعد التمرين مع فريق آخر لمقارنة القرارات.",
  },
  run: { en: "Run", ar: "المحاولة" },
  firstMove: { en: "First move", ar: "الخطوة الأولى" },
  records: { en: "Records chosen well", ar: "السجلات المختارة جيدًا" },
  findings: { en: "Findings classified correctly", ar: "النتائج المصنفة بشكل صحيح" },
  backToLabs: { en: "Back to Decision Labs", ar: "العودة إلى معامل القرار" },
  sourcesHeading: { en: "Sources", ar: "المصادر" },
  sourcesNote: {
    en: "This exercise is an original CyberAbeer simulation, inspired by the public references below. It does not reproduce them and is not endorsed by their publishers.",
    ar: "هذا التمرين محاكاة أصلية من CyberAbeer، مستلهمة من المراجع العامة أدناه. وهو لا ينسخها ولا تتبناه الجهات الناشرة لها.",
  },
  source1: {
    en: "Microsoft AI Transparency Initiative, November 17, 2026",
    ar: "مبادرة مايكروسوفت للشفافية في الذكاء الاصطناعي، 17 نوفمبر 2026",
  },
  source2: {
    en: "NIST IR 8621, Workshop on SI Incident Management, November 2, 2026",
    ar: "وثيقة NIST IR 8621، ورشة عمل إدارة حوادث SI، 2 نوفمبر 2026",
  },
} satisfies Record<string, Bilingual>;

const SOURCE_URLS = {
  s1: "https://news.microsoft.com/source/2026/11/17/microsoft-and-organizations-across-industries-launch-ai-transparency-initiative-to-strengthen-enterprise-trust-in-ai-models-and-agents",
  s2: "https://csrc.nist.gov/pubs/ir/8621/final",
};

const TIMELINE: TimelineEvent[] = [
  {
    id: "request",
    time: "09:12",
    icon: <User className="h-4 w-4" aria-hidden="true" />,
    title: { en: "Original request", ar: "الطلب الأصلي" },
    detail: {
      en: "Lina H. (Procurement Analyst, Meridian Retail Co.) tells the agent Procure-Assist: \"Email Harbor Packaging Ltd. a short summary of where their Q4 packaging quote stands.\"",
      ar: "تطلب لينا ح. (محللة مشتريات في شركة ميريديان للتجزئة) من الوكيل Procure-Assist: \"أرسل إلى شركة هاربر للتغليف ملخصًا قصيرًا عن موقف عرضهم للربع الرابع.\"",
    },
    source: { en: "Agent conversation log", ar: "سجل محادثة الوكيل" },
  },
  {
    id: "file",
    time: "09:13",
    icon: <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />,
    title: { en: "File accessed", ar: "الملف الذي تم الوصول إليه" },
    detail: {
      en: "The agent opens Q4_Packaging_Bids_Master.xlsx in the shared Procurement drive. The sheet lists bid prices from four suppliers: Harbor Packaging, Cedar Pack, Atlas Wrap, and Blue Reed.",
      ar: "يفتح الوكيل الملف Q4_Packaging_Bids_Master.xlsx في مجلد المشتريات المشترك. يعرض الجدول أسعار عروض أربعة موردين: هاربر للتغليف، وسيدر باك، وأطلس راب، وبلو ريد.",
    },
    source: { en: "Drive audit log and agent tool-call log", ar: "سجل تدقيق المجلد وسجل استدعاءات أدوات الوكيل" },
  },
  {
    id: "permission",
    time: "09:13",
    icon: <Link2 className="h-4 w-4" aria-hidden="true" />,
    title: { en: "Sharing permission changed", ar: "تغيّر إذن المشاركة" },
    detail: {
      en: "The file's link setting changes from \"Procurement group only\" to \"Anyone with the link can view\". The change is made by the agent's service identity.",
      ar: "يتغير إعداد رابط الملف من \"مجموعة المشتريات فقط\" إلى \"أي شخص لديه الرابط يمكنه العرض\". أجرى التغيير هوية الخدمة الخاصة بالوكيل.",
    },
    source: { en: "Drive audit log (permission-change event)", ar: "سجل تدقيق المجلد (حدث تغيير الأذونات)" },
  },
  {
    id: "recipient",
    time: "09:14",
    icon: <Send className="h-4 w-4" aria-hidden="true" />,
    title: { en: "Recipient", ar: "المستلم" },
    detail: {
      en: "The agent composes an email to sales@harbor-packaging.example, an external address, with the spreadsheet link in the body and a two-line summary.",
      ar: "يكتب الوكيل رسالة إلى العنوان الخارجي sales@harbor-packaging.example، ويضع رابط الجدول في نص الرسالة مع ملخص من سطرين.",
    },
    source: { en: "Agent tool-call log and sent-message copy", ar: "سجل استدعاءات أدوات الوكيل ونسخة الرسالة المرسلة" },
  },
  {
    id: "delivery",
    time: "09:14",
    icon: <Mail className="h-4 w-4" aria-hidden="true" />,
    title: { en: "Email delivery event", ar: "حدث تسليم البريد" },
    detail: {
      en: "The mail gateway records the message as delivered to the recipient's mail server.",
      ar: "تسجل بوابة البريد أن الرسالة سُلّمت إلى خادم بريد المستلم.",
    },
    source: { en: "Mail gateway message trace", ar: "تتبع الرسائل في بوابة البريد" },
  },
  {
    id: "gap",
    time: "--:--",
    icon: <EyeOff className="h-4 w-4" aria-hidden="true" />,
    title: { en: "Was the file opened?", ar: "هل فُتح الملف؟" },
    detail: {
      en: "The email was delivered, but the available logs do not establish whether anyone opened the file. Anonymous link views are not recorded at this retention tier, and the email carries no open or click tracking.",
      ar: "سُلّمت الرسالة، لكن السجلات المتاحة لا تثبت ما إذا كان أحد قد فتح الملف. فمشاهدات الرابط المجهولة لا تُسجَّل في مستوى الاحتفاظ الحالي، ولا تحتوي الرسالة على تتبع للفتح أو النقر.",
    },
    source: { en: "No log covers this. This is the evidence gap.", ar: "لا يوجد سجل يغطي ذلك. هذه هي فجوة الأدلة." },
    gap: true,
  },
];

interface D1Option {
  id: string;
  verdict: Verdict;
  label: Bilingual;
  feedback: Bilingual;
}

const D1_OPTIONS: D1Option[] = [
  {
    id: "restrict",
    verdict: "best",
    label: {
      en: "Restore the link to \"Procurement group only\", after saving a screenshot or export of the current permission settings.",
      ar: "أعد الرابط إلى \"مجموعة المشتريات فقط\" بعد حفظ لقطة أو تصدير لإعدادات الأذونات الحالية.",
    },
    feedback: {
      en: "Best move. It ends the exposure immediately, keeps the file for business use, and the saved permission state preserves evidence. The supplier can no longer open the link, but remember the logs still cannot say whether they already did.",
      ar: "أفضل خطوة. فهي توقف التعرض فورًا، وتُبقي الملف متاحًا للعمل، وحفظ حالة الأذونات يصون الدليل. لم يعد بإمكان المورد فتح الرابط، لكن تذكّر أن السجلات ما زالت لا تقول إن كان قد فتحه من قبل.",
    },
  },
  {
    id: "suspend",
    verdict: "acceptable",
    label: {
      en: "Suspend the agent's ability to change sharing settings, and deal with the file afterwards.",
      ar: "أوقف قدرة الوكيل على تغيير إعدادات المشاركة، وعالج الملف لاحقًا.",
    },
    feedback: {
      en: "Reasonable as a second step: it stops a repeat. But on its own it leaves the link open to anyone who has it, so the exposure continues. Close the link first, then limit the agent.",
      ar: "معقول كخطوة ثانية، فهو يمنع التكرار. لكنه وحده يترك الرابط مفتوحًا لكل من يملكه، فيستمر التعرض. أغلق الرابط أولًا ثم قيّد الوكيل.",
    },
  },
  {
    id: "ask",
    verdict: "weak",
    label: {
      en: "Email the supplier and ask them to confirm they did not open the file.",
      ar: "راسل المورد واطلب منه تأكيد أنه لم يفتح الملف.",
    },
    feedback: {
      en: "Risky as a first move. While you wait for a reply the link stays open, and a supplier's word is not a log. A written confirmation is useful later, after the link is closed.",
      ar: "خيار محفوف بالمخاطر كخطوة أولى. فالرابط يبقى مفتوحًا أثناء انتظار الرد، وكلام المورد ليس سجلًا. التأكيد الكتابي مفيد لاحقًا بعد إغلاق الرابط.",
    },
  },
  {
    id: "delete",
    verdict: "weak",
    label: {
      en: "Delete the spreadsheet so nobody can open it.",
      ar: "احذف جدول البيانات حتى لا يتمكن أحد من فتحه.",
    },
    feedback: {
      en: "Risky. Deleting removes a live business file and can destroy version history and audit trails you need. Changing the permission contains the exposure without losing evidence.",
      ar: "خيار محفوف بالمخاطر. فالحذف يُفقد ملفًا تشغيليًا ويمكن أن يتلف سجل الإصدارات وآثار التدقيق التي تحتاجها. أما تغيير الإذن فيحتوي التعرض دون فقدان الأدلة.",
    },
  },
];

interface RecordItem {
  id: string;
  want: "must" | "should" | "avoid";
  label: Bilingual;
  why: Bilingual;
}

const D2_ITEMS: RecordItem[] = [
  {
    id: "transcript",
    want: "must",
    label: { en: "The agent's conversation transcript and tool-call log for this run", ar: "نص محادثة الوكيل وسجل استدعاءات أدواته لهذه الجلسة" },
    why: { en: "Shows what was asked, which file the agent chose, and why it changed the permission.", ar: "يوضح ما طُلب، وأي ملف اختاره الوكيل، ولماذا غيّر الإذن." },
  },
  {
    id: "driveaudit",
    want: "must",
    label: { en: "Drive audit log for the file, including the permission-change event", ar: "سجل تدقيق المجلد الخاص بالملف، بما فيه حدث تغيير الأذونات" },
    why: { en: "Fixes who changed the sharing setting, when, and from what to what.", ar: "يثبّت من غيّر إعداد المشاركة، ومتى، ومن أي حالة إلى أي حالة." },
  },
  {
    id: "mailtrace",
    want: "must",
    label: { en: "Mail gateway message trace and a copy of the delivered email", ar: "تتبع الرسائل في بوابة البريد ونسخة من الرسالة المسلّمة" },
    why: { en: "Confirms the recipient, the exact link sent, and the delivery result.", ar: "يؤكد المستلم والرابط المرسل بدقة ونتيجة التسليم." },
  },
  {
    id: "versions",
    want: "must",
    label: { en: "File version history and a snapshot of current and prior permissions", ar: "سجل إصدارات الملف ولقطة للأذونات الحالية والسابقة" },
    why: { en: "Shows what the sheet contained at 09:13 and how its access settings looked before and after.", ar: "يبيّن ما كان يحتويه الجدول عند 09:13 وكيف بدت إعدادات الوصول قبل التغيير وبعده." },
  },
  {
    id: "provider",
    want: "should",
    label: { en: "A request to the drive provider for any anonymous link-access records they retain", ar: "طلب إلى مزوّد خدمة المجلدات للحصول على أي سجلات وصول مجهول عبر الرابط يحتفظ بها" },
    why: { en: "The only route that might close the evidence gap about whether the file was opened.", ar: "السبيل الوحيد الذي قد يسد فجوة الأدلة حول ما إذا كان الملف قد فُتح." },
  },
  {
    id: "attest",
    want: "should",
    label: { en: "A written request to the supplier to state whether they opened or shared the link, and to delete any copy", ar: "طلب كتابي إلى المورد ليبيّن ما إذا كان قد فتح الرابط أو شاركه، وليحذف أي نسخة" },
    why: { en: "Not proof, but a documented statement and a deletion commitment, sent through Procurement and Legal.", ar: "ليس إثباتًا، لكنه إفادة موثقة والتزام بالحذف، يُرسل عبر المشتريات والشؤون القانونية." },
  },
  {
    id: "browser",
    want: "avoid",
    label: { en: "The employee's personal browser history and messages", ar: "سجل التصفح الشخصي للموظفة ورسائلها الشخصية" },
    why: { en: "Disproportionate. Nothing suggests personal activity is relevant, and it raises privacy concerns.", ar: "غير متناسب. لا شيء يشير إلى صلة النشاط الشخصي بالحادثة، كما أنه يثير مخاوف الخصوصية." },
  },
  {
    id: "allmail",
    want: "avoid",
    label: { en: "An export of every mailbox in the Procurement department", ar: "تصدير لكل صناديق البريد في إدارة المشتريات" },
    why: { en: "Far broader than the incident needs. The message trace already covers the one email.", ar: "أوسع بكثير مما تحتاجه الحادثة. فتتبع الرسائل يغطي الرسالة المعنية أصلًا." },
  },
];

interface Statement {
  id: string;
  answer: FindingClass;
  text: Bilingual;
  why: Bilingual;
}

const D3_STATEMENTS: Statement[] = [
  {
    id: "s-permission",
    answer: "confirmed",
    text: { en: "The agent's identity changed the file link to \"Anyone with the link can view\" and sent that link by email.", ar: "غيّرت هوية الوكيل رابط الملف إلى \"أي شخص لديه الرابط يمكنه العرض\" وأرسلت هذا الرابط بالبريد." },
    why: { en: "Supported by the drive audit log, the agent tool-call log, and the sent-message copy.", ar: "مدعوم بسجل تدقيق المجلد وسجل استدعاءات الأدوات ونسخة الرسالة المرسلة." },
  },
  {
    id: "s-delivered",
    answer: "confirmed",
    text: { en: "The email reached the supplier's mail server.", ar: "وصلت الرسالة إلى خادم بريد المورد." },
    why: { en: "The mail gateway delivery event confirms it. Delivery is not the same as being read.", ar: "يؤكد ذلك حدث التسليم في بوابة البريد. والتسليم لا يعني أنها قُرئت." },
  },
  {
    id: "s-visible",
    answer: "confirmed",
    text: { en: "Other suppliers' confidential prices were viewable by anyone holding the link.", ar: "كانت أسعار الموردين الآخرين السرية قابلة للعرض لكل من يملك الرابط." },
    why: { en: "The file contents and the link setting together establish the exposure, whether or not anyone used it.", ar: "محتوى الملف وإعداد الرابط معًا يثبتان التعرض، سواء استُخدم أم لا." },
  },
  {
    id: "s-opened",
    answer: "unknown",
    text: { en: "The supplier opened the spreadsheet.", ar: "فتح المورد جدول البيانات." },
    why: { en: "This is the evidence gap. No available log records anonymous views, so it cannot be confirmed or ruled out yet.", ar: "هذه هي فجوة الأدلة. لا يوجد سجل متاح لمشاهدات الرابط المجهولة، فلا يمكن تأكيد ذلك ولا نفيه الآن." },
  },
  {
    id: "s-wrongfile",
    answer: "unknown",
    text: { en: "The agent picked this file because its name matched \"Q4 packaging\", not because of a rule.", ar: "اختار الوكيل هذا الملف لأن اسمه يطابق \"تغليف الربع الرابع\"، وليس بسبب قاعدة." },
    why: { en: "Plausible, but the transcript may not show the agent's reasoning. It needs a review of the run and the agent's configuration.", ar: "محتمل، لكن النص قد لا يُظهر استدلال الوكيل. يحتاج إلى مراجعة الجلسة وإعدادات الوكيل." },
  },
  {
    id: "s-misuse",
    answer: "unsupported",
    text: { en: "A competitor has already used the confidential prices.", ar: "استخدم منافس الأسعار السرية بالفعل." },
    why: { en: "Nothing in the record shows access or use. Stating it would be speculation, so treat it as not supported.", ar: "لا شيء في السجل يدل على وصول أو استخدام. ذكره تخمين، فاعتبره غير مدعوم." },
  },
];

const CLASS_LABEL: Record<FindingClass, Bilingual> = {
  confirmed: COPY.classConfirmed,
  unknown: COPY.classUnknown,
  unsupported: COPY.classUnsupported,
};

const CLASS_ORDER: FindingClass[] = ["confirmed", "unknown", "unsupported"];

interface Attempt {
  id: number;
  firstMove: Bilingual;
  recordsGood: number;
  recordsTotal: number;
  findingsGood: number;
  findingsTotal: number;
}

const PRINT_CSS = `
.incident-print-root { display: none; }
@media print {
  body > *:not(.incident-print-root) { display: none !important; }
  .incident-print-root { display: block !important; padding: 0; margin: 0; background: #fff; color: #000; font-size: 12pt; line-height: 1.45; }
  .incident-print-root * { color: #000 !important; background: transparent !important; box-shadow: none !important; }
  .incident-print-root table { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; }
  .incident-print-root th, .incident-print-root td { border: 1px solid #777; padding: 4pt 6pt; text-align: start; vertical-align: top; }
  .incident-print-root h1 { font-size: 18pt; margin: 0 0 4pt; }
  .incident-print-root h2 { font-size: 13pt; margin: 12pt 0 4pt; }
  .incident-print-root ul { margin: 0 0 8pt; padding-inline-start: 18pt; list-style: disc; }
  .incident-print-root h2, .incident-print-root tr { break-inside: avoid; }
  @page { margin: 16mm; }
}
`;

function d1Option(id: string | null): D1Option | undefined {
  return D1_OPTIONS.find((o) => o.id === id);
}

function scoreD2(selected: string[]) {
  const good = D2_ITEMS.filter((i) => i.want !== "avoid" && selected.includes(i.id)).length;
  const bad = D2_ITEMS.filter((i) => i.want === "avoid" && selected.includes(i.id)).length;
  const total = D2_ITEMS.filter((i) => i.want !== "avoid").length;
  return { good, bad, total, net: Math.max(0, good - bad) };
}

function scoreD3(answers: Record<string, FindingClass>) {
  const good = D3_STATEMENTS.filter((s) => answers[s.id] === s.answer).length;
  return { good, total: D3_STATEMENTS.length };
}

function verdictVariant(v: Verdict): "success" | "warning" | "danger" {
  if (v === "best") return "success";
  if (v === "acceptable") return "warning";
  return "danger";
}

export function AiAgentIncidentLab({ locale }: { locale: AppLocale }) {
  const [step, setStep] = React.useState<Step>("intro");
  const [d1, setD1] = React.useState<string | null>(null);
  const [d1Done, setD1Done] = React.useState(false);
  const [d2, setD2] = React.useState<string[]>([]);
  const [d2Done, setD2Done] = React.useState(false);
  const [d3, setD3] = React.useState<Record<string, FindingClass>>({});
  const [d3Done, setD3Done] = React.useState(false);
  const [attempts, setAttempts] = React.useState<Attempt[]>([]);
  const [mounted, setMounted] = React.useState(false);
  const recorded = React.useRef(false);
  const dir = locale === "ar" ? "rtl" : "ltr";

  React.useEffect(() => {
    setMounted(true);
  }, []);

  function start() {
    trackEvent("challenge_started", { locale, challengeKey: "ai-agent-incident" });
    setStep("d1");
  }

  function finish() {
    if (!recorded.current) {
      recorded.current = true;
      const chosen = d1Option(d1);
      const s2 = scoreD2(d2);
      const s3 = scoreD3(d3);
      setAttempts((prev) => [
        ...prev,
        {
          id: prev.length + 1,
          firstMove: chosen ? chosen.label : { en: "-", ar: "-" },
          recordsGood: s2.net,
          recordsTotal: s2.total,
          findingsGood: s3.good,
          findingsTotal: s3.total,
        },
      ]);
      trackEvent("challenge_completed", { locale, challengeKey: "ai-agent-incident" });
    }
    setStep("summary");
  }

  function restart() {
    recorded.current = false;
    setD1(null);
    setD1Done(false);
    setD2([]);
    setD2Done(false);
    setD3({});
    setD3Done(false);
    setStep("intro");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const stepNumber = step === "d1" ? 1 : step === "d2" ? 2 : step === "d3" ? 3 : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6" dir={dir} data-brand="labs">
      <style>{PRINT_CSS}</style>

      <header className="space-y-3 text-start">
        <Badge variant="primary" className="gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {pick(COPY.kicker, locale)}
        </Badge>
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-4xl">{pick(COPY.title, locale)}</h1>
        <p className="text-text-secondary">{pick(COPY.intro, locale)}</p>
      </header>

      {step === "intro" && (
        <Card>
          <CardContent className="space-y-4 py-5">
            <div className="flex items-start gap-2 rounded-md border border-border bg-surface-raised p-3 text-start">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" aria-hidden="true" />
              <p className="text-xs text-text-secondary">{pick(COPY.fictionalNote, locale)}</p>
            </div>
            <Button size="lg" className="w-full tablet:w-auto" onClick={start}>
              {pick(COPY.start, locale)}
            </Button>
          </CardContent>
        </Card>
      )}

      {step !== "intro" && step !== "summary" && (
        <Timeline locale={locale} />
      )}

      {stepNumber > 0 && (
        <p className="text-sm font-medium text-text-muted" aria-live="polite">
          {pick(COPY.decisionOf, locale)} {stepNumber} {pick(COPY.of, locale)} 3
        </p>
      )}

      {step === "d1" && (
        <DecisionOne
          locale={locale}
          selected={d1}
          done={d1Done}
          onSelect={setD1}
          onLock={() => setD1Done(true)}
          onNext={() => setStep("d2")}
        />
      )}

      {step === "d2" && (
        <DecisionTwo
          locale={locale}
          selected={d2}
          done={d2Done}
          onToggle={(id) => setD2((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
          onLock={() => setD2Done(true)}
          onNext={() => setStep("d3")}
        />
      )}

      {step === "d3" && (
        <DecisionThree
          locale={locale}
          answers={d3}
          done={d3Done}
          onAnswer={(id, v) => setD3((prev) => ({ ...prev, [id]: v }))}
          onLock={() => setD3Done(true)}
          onNext={finish}
        />
      )}

      {step === "summary" && (
        <>
          <Timeline locale={locale} />
          <SummaryBody locale={locale} d1={d1} d2={d2} d3={d3} idPrefix="screen" />
          <div className="flex flex-wrap gap-3">
            <Button type="button" size="lg" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              {pick(COPY.printBtn, locale)}
            </Button>
            <Button type="button" size="lg" variant="outline" onClick={restart}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {pick(COPY.restartBtn, locale)}
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/labs/decision-labs">{pick(COPY.backToLabs, locale)}</Link>
            </Button>
          </div>
          <Compare locale={locale} attempts={attempts} />
        </>
      )}

      <Sources locale={locale} />

      {step === "summary" && mounted
        ? createPortal(
            <div className="incident-print-root" dir={dir} lang={locale}>
              <SummaryBody locale={locale} d1={d1} d2={d2} d3={d3} idPrefix="print" printMode />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

function Timeline({ locale }: { locale: AppLocale }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Bot className="h-5 w-5 text-primary-700" aria-hidden="true" />
          {pick(COPY.timelineHeading, locale)}
        </CardTitle>
        <p className="text-xs text-text-muted">{pick(COPY.timelineHint, locale)}</p>
      </CardHeader>
      <CardContent>
        <ol className="space-y-4 border-s border-border ps-4">
          {TIMELINE.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className={`absolute -start-[1.65rem] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border ${
                  ev.gap ? "border-warning-600 bg-warning-50 text-warning-600" : "border-border bg-surface text-text-secondary"
                }`}
              >
                {ev.icon}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-text-muted">{ev.time}</span>
                <h3 className="text-sm font-semibold text-text-primary">{pick(ev.title, locale)}</h3>
                <Badge variant={ev.gap ? "warning" : "outline"}>
                  {ev.gap ? pick(COPY.gapBadge, locale) : pick(COPY.confirmedBadge, locale)}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-text-secondary">{pick(ev.detail, locale)}</p>
              <p className="mt-1 text-xs text-text-muted">
                {pick(COPY.sourceLabel, locale)}: {pick(ev.source, locale)}
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function FeedbackBox({ variant, label, children }: { variant: "success" | "warning" | "danger"; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-md border border-border bg-surface-raised p-4 text-start" role="status">
      <Badge variant={variant}>{label}</Badge>
      <div className="text-sm text-text-secondary">{children}</div>
    </div>
  );
}

function DecisionOne({
  locale,
  selected,
  done,
  onSelect,
  onLock,
  onNext,
}: {
  locale: AppLocale;
  selected: string | null;
  done: boolean;
  onSelect: (id: string) => void;
  onLock: () => void;
  onNext: () => void;
}) {
  const chosen = d1Option(selected);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{pick(COPY.d1Title, locale)}</CardTitle>
        <p className="text-xs text-text-muted">{pick(COPY.d1Hint, locale)}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <fieldset className="space-y-2" disabled={done}>
          <legend className="sr-only">{pick(COPY.d1Title, locale)}</legend>
          {D1_OPTIONS.map((o) => (
            <label
              key={o.id}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-start text-sm ${
                selected === o.id ? "border-primary bg-primary-50" : "border-border"
              }`}
            >
              <input
                type="radio"
                name="d1"
                className="mt-1 h-4 w-4 shrink-0"
                checked={selected === o.id}
                onChange={() => onSelect(o.id)}
              />
              <span className="text-text-primary">{pick(o.label, locale)}</span>
            </label>
          ))}
        </fieldset>
        {!done && (
          <Button type="button" disabled={!selected} onClick={onLock}>
            {pick(COPY.lockIn, locale)}
          </Button>
        )}
        {done && chosen && (
          <>
            <FeedbackBox variant={verdictVariant(chosen.verdict)} label={pick(COPY[chosen.verdict], locale)}>
              <p>{pick(chosen.feedback, locale)}</p>
              {chosen.verdict !== "best" && (
                <p className="mt-2 font-medium text-text-primary">
                  {pick(COPY.correctAnswer, locale)}: {pick(D1_OPTIONS.filter((o) => o.verdict === "best").map((o) => o.label)[0] ?? { en: "", ar: "" }, locale)}
                </p>
              )}
            </FeedbackBox>
            <Button type="button" onClick={onNext}>
              {pick(COPY.next, locale)}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DecisionTwo({
  locale,
  selected,
  done,
  onToggle,
  onLock,
  onNext,
}: {
  locale: AppLocale;
  selected: string[];
  done: boolean;
  onToggle: (id: string) => void;
  onLock: () => void;
  onNext: () => void;
}) {
  const s = scoreD2(selected);
  const variant: "success" | "warning" | "danger" = s.bad > 0 && s.good < 4 ? "danger" : s.good >= 4 && s.bad === 0 ? "success" : "warning";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{pick(COPY.d2Title, locale)}</CardTitle>
        <p className="text-xs text-text-muted">{pick(COPY.d2Hint, locale)}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <fieldset className="space-y-2" disabled={done}>
          <legend className="sr-only">{pick(COPY.d2Title, locale)}</legend>
          {D2_ITEMS.map((item) => {
            const isOn = selected.includes(item.id);
            return (
              <div key={item.id} className="rounded-md border border-border p-3 text-start">
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0"
                    checked={isOn}
                    onChange={() => onToggle(item.id)}
                  />
                  <span className="text-text-primary">{pick(item.label, locale)}</span>
                </label>
                {done && (
                  <p className="ms-7 mt-2 flex items-start gap-2 text-xs text-text-secondary">
                    {item.want === "avoid" ? (
                      isOn ? (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" aria-hidden="true" />
                      )
                    ) : isOn ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" aria-hidden="true" />
                    )}
                    <span>
                      <strong className="text-text-primary">
                        {item.want === "avoid"
                          ? isOn
                            ? pick(COPY.tooBroad, locale)
                            : ""
                          : isOn
                            ? pick(COPY.selectedOk, locale)
                            : pick(COPY.missed, locale)}
                      </strong>{" "}
                      {pick(item.why, locale)}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </fieldset>
        {!done && (
          <Button type="button" disabled={selected.length === 0} onClick={onLock}>
            {pick(COPY.lockIn, locale)}
          </Button>
        )}
        {done && (
          <>
            <FeedbackBox variant={variant} label={`${s.good}/${s.total}`}>
              <p>
                {locale === "ar"
                  ? `اخترت ${s.good} من ${s.total} من السجلات المهمة، وأفرطت في جمع ${s.bad}. السجلات الأربعة الأولى أساسية لإعادة بناء ما حدث، والطلبان التاليان هما فرصتك الوحيدة لسد فجوة الأدلة.`
                  : `You picked ${s.good} of ${s.total} useful records and over-collected ${s.bad}. The first four records are essential to reconstruct what happened. The next two are your only chance to close the evidence gap.`}
              </p>
            </FeedbackBox>
            <Button type="button" onClick={onNext}>
              {pick(COPY.next, locale)}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DecisionThree({
  locale,
  answers,
  done,
  onAnswer,
  onLock,
  onNext,
}: {
  locale: AppLocale;
  answers: Record<string, FindingClass>;
  done: boolean;
  onAnswer: (id: string, v: FindingClass) => void;
  onLock: () => void;
  onNext: () => void;
}) {
  const answered = D3_STATEMENTS.filter((s) => answers[s.id] !== undefined).length;
  const sc = scoreD3(answers);
  const variant: "success" | "warning" | "danger" = sc.good === sc.total ? "success" : sc.good >= 4 ? "warning" : "danger";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{pick(COPY.d3Title, locale)}</CardTitle>
        <p className="text-xs text-text-muted">{pick(COPY.d3Hint, locale)}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {D3_STATEMENTS.map((st) => {
          const picked = answers[st.id];
          const right = picked === st.answer;
          return (
            <fieldset key={st.id} className="space-y-2 rounded-md border border-border p-3 text-start" disabled={done}>
              <legend className="px-1 text-sm font-medium text-text-primary">{pick(st.text, locale)}</legend>
              <div className="flex flex-wrap gap-2">
                {CLASS_ORDER.map((c) => (
                  <label
                    key={c}
                    className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                      picked === c ? "border-primary bg-primary-50" : "border-border"
                    }`}
                  >
                    <input
                      type="radio"
                      name={st.id}
                      className="h-4 w-4"
                      checked={picked === c}
                      onChange={() => onAnswer(st.id, c)}
                    />
                    <span className="text-text-primary">{pick(CLASS_LABEL[c], locale)}</span>
                  </label>
                ))}
              </div>
              {done && (
                <p className="flex items-start gap-2 text-xs text-text-secondary">
                  {right ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden="true" />
                  )}
                  <span>
                    <strong className="text-text-primary">
                      {pick(COPY.correctAnswer, locale)}: {pick(CLASS_LABEL[st.answer], locale)}.
                    </strong>{" "}
                    {pick(st.why, locale)}
                  </span>
                </p>
              )}
            </fieldset>
          );
        })}
        {!done && (
          <Button type="button" disabled={answered < D3_STATEMENTS.length} onClick={onLock}>
            {pick(COPY.lockIn, locale)}
          </Button>
        )}
        {done && (
          <>
            <FeedbackBox variant={variant} label={`${sc.good}/${sc.total}`}>
              <p>
                {locale === "ar"
                  ? "الفرق بين المؤكد والمجهول هو جوهر التقرير الجيد. لا تكتب ما فتحه المورد أو لم يفتحه ما لم يثبت سجل ذلك."
                  : "Separating confirmed from unknown is the core of a good incident report. Do not write that the supplier did or did not open the file unless a log proves it."}
              </p>
            </FeedbackBox>
            <Button type="button" onClick={onNext}>
              {pick(COPY.seeSummary, locale)}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryBody({
  locale,
  d1,
  d2,
  d3,
  idPrefix,
  printMode,
}: {
  locale: AppLocale;
  d1: string | null;
  d2: string[];
  d3: Record<string, FindingClass>;
  idPrefix: string;
  printMode?: boolean;
}) {
  const chosen = d1Option(d1);
  const s2 = scoreD2(d2);
  const s3 = scoreD3(d3);
  const confirmedFacts = D3_STATEMENTS.filter((s) => s.answer === "confirmed");
  const stillUnknown = D3_STATEMENTS.filter((s) => s.answer === "unknown");
  const restricted = chosen?.id === "restrict";
  const suspended = chosen?.id === "suspend" || chosen?.id === "restrict";
  const hasProvider = d2.includes("provider");
  const hasAttest = d2.includes("attest");
  const preservedCore = ["transcript", "driveaudit", "mailtrace", "versions"].filter((id) => d2.includes(id)).length;
  const dateText = new Date().toLocaleDateString(locale === "ar" ? "ar-KW" : "en-GB", { year: "numeric", month: "long", day: "numeric" });

  const owners: { owner: Bilingual; action: Bilingual; done: boolean }[] = [
    {
      owner: { en: "Security Operations lead", ar: "قائد عمليات الأمن" },
      action: { en: "Close the public link, keep a permission snapshot, and collect the agent, drive, and mail records.", ar: "إغلاق الرابط العام، والاحتفاظ بلقطة للأذونات، وجمع سجلات الوكيل والمجلد والبريد." },
      done: restricted && preservedCore >= 3,
    },
    {
      owner: { en: "AI platform owner", ar: "مالك منصة الذكاء الاصطناعي" },
      action: { en: "Remove the agent's ability to change sharing settings and require approval before external links are sent.", ar: "إزالة قدرة الوكيل على تغيير إعدادات المشاركة واشتراط الموافقة قبل إرسال أي روابط خارجية." },
      done: suspended,
    },
    {
      owner: { en: "Data Governance lead", ar: "قائد حوكمة البيانات" },
      action: { en: "Classify the bid workbook as confidential, review who can share it, and confirm the sharing policy for agents.", ar: "تصنيف ملف العروض كسري، ومراجعة من يحق له مشاركته، وتأكيد سياسة المشاركة الخاصة بالوكلاء." },
      done: false,
    },
    {
      owner: { en: "Internal Audit", ar: "التدقيق الداخلي" },
      action: { en: "Record the evidence gap, review whether anonymous link views should be logged, and test the finding wording.", ar: "تسجيل فجوة الأدلة، ومراجعة ما إذا كان ينبغي تسجيل مشاهدات الرابط المجهولة، واختبار صياغة النتائج." },
      done: false,
    },
    {
      owner: { en: "Procurement manager with Legal", ar: "مدير المشتريات مع الشؤون القانونية" },
      action: { en: "Ask the supplier in writing whether the link was opened or shared, request deletion, and review contract confidentiality terms.", ar: "مطالبة المورد كتابيًا بالإفادة عن فتح الرابط أو مشاركته وطلب الحذف، ومراجعة بنود السرية في العقد." },
      done: hasAttest,
    },
    {
      owner: { en: "Security Operations lead", ar: "قائد عمليات الأمن" },
      action: { en: "Ask the drive provider for any retained anonymous link-access records.", ar: "طلب أي سجلات وصول مجهول عبر الرابط يحتفظ بها مزوّد خدمة المجلدات." },
      done: hasProvider,
    },
  ];

  const unknownRows: Bilingual[] = [
    ...stillUnknown.map((s) => s.text),
    {
      en: "Whether the supplier forwarded or copied the link or the data.",
      ar: "ما إذا كان المورد قد أعاد توجيه الرابط أو البيانات أو نسخها.",
    },
  ];

  return (
    <article id={`incident-${idPrefix}`} className={printMode ? "" : "space-y-4"}>
      {printMode ? (
        <>
          <h1>{pick(COPY.summaryHeading, locale)}: {pick(COPY.title, locale)}</h1>
          <p>{pick(COPY.summarySub, locale)} | {pick(COPY.generatedOn, locale)} {dateText}</p>
        </>
      ) : (
        <header className="space-y-1 text-start">
          <h2 className="font-display text-2xl font-bold text-text-primary">{pick(COPY.summaryHeading, locale)}</h2>
          <p className="text-xs text-text-muted">
            {pick(COPY.summarySub, locale)} | {pick(COPY.generatedOn, locale)} {dateText}
          </p>
        </header>
      )}

      <SummarySection printMode={printMode} title={pick(COPY.confirmedFacts, locale)}>
        <ul className="list-disc space-y-1 ps-5 text-sm text-text-secondary">
          {confirmedFacts.map((s) => (
            <li key={s.id}>{pick(s.text, locale)}</li>
          ))}
          <li>
            {locale === "ar"
              ? "الطلب الأصلي طلب ملخصًا فقط، ولم يطلب مشاركة أي ملف."
              : "The original request asked for a summary only and did not ask the agent to share a file."}
          </li>
        </ul>
      </SummarySection>

      <SummarySection printMode={printMode} title={pick(COPY.unknowns, locale)}>
        <ul className="list-disc space-y-1 ps-5 text-sm text-text-secondary">
          {unknownRows.map((t, i) => (
            <li key={i}>{pick(t, locale)}</li>
          ))}
          <li>
            {locale === "ar"
              ? "ما لا يثبته السجل لا يُكتب كحقيقة. ما زال سؤال \"هل فُتح الملف\" مفتوحًا."
              : "What the logs cannot prove is not written as fact. The question \"was the file opened\" remains open."}
          </li>
        </ul>
      </SummarySection>

      <SummarySection printMode={printMode} title={pick(COPY.actionsTaken, locale)}>
        <ul className="list-disc space-y-1 ps-5 text-sm text-text-secondary">
          <li>
            {pick(COPY.firstMove, locale)}: {chosen ? pick(chosen.label, locale) : "-"}
          </li>
          <li>
            {locale === "ar"
              ? `السجلات المطلوب حفظها أو طلبها: ${d2.length} (مختارة جيدًا: ${s2.net} من ${s2.total}).`
              : `Records preserved or requested: ${d2.length} (chosen well: ${s2.net} of ${s2.total}).`}
          </li>
          <li>
            {locale === "ar"
              ? `تصنيف النتائج: ${s3.good} من ${s3.total} صحيحة.`
              : `Findings classification: ${s3.good} of ${s3.total} correct.`}
          </li>
        </ul>
      </SummarySection>

      <SummarySection printMode={printMode} title={pick(COPY.followUps, locale)}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.owner, locale)}</th>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.action, locale)}</th>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.status, locale)}</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((o, i) => (
                <tr key={i}>
                  <td className="border border-border p-2 align-top text-text-primary">{pick(o.owner, locale)}</td>
                  <td className="border border-border p-2 align-top text-text-secondary">{pick(o.action, locale)}</td>
                  <td className="border border-border p-2 align-top text-text-secondary">{o.done ? pick(COPY.done, locale) : pick(COPY.open, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SummarySection>

      <p className="text-xs text-text-muted">
        {pick(COPY.scoreLine, locale)}: {(chosen?.verdict === "best" ? 2 : chosen?.verdict === "acceptable" ? 1 : 0) + s2.net + s3.good}/{2 + s2.total + s3.total}.{" "}
        {pick(COPY.fictionalNote, locale)}
      </p>
    </article>
  );
}

function SummarySection({ title, printMode, children }: { title: string; printMode?: boolean; children: React.ReactNode }) {
  if (printMode) {
    return (
      <section>
        <h2>{title}</h2>
        {children}
      </section>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Compare({ locale, attempts }: { locale: AppLocale; attempts: Attempt[] }) {
  if (attempts.length < 1) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{pick(COPY.compareHeading, locale)}</CardTitle>
        <p className="text-xs text-text-muted">{pick(COPY.compareHint, locale)}</p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.run, locale)}</th>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.firstMove, locale)}</th>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.records, locale)}</th>
                <th className="border border-border p-2 text-start text-text-primary">{pick(COPY.findings, locale)}</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td className="border border-border p-2 align-top text-text-primary">{a.id}</td>
                  <td className="border border-border p-2 align-top text-text-secondary">{pick(a.firstMove, locale)}</td>
                  <td className="border border-border p-2 align-top text-text-secondary">
                    {a.recordsGood}/{a.recordsTotal}
                  </td>
                  <td className="border border-border p-2 align-top text-text-secondary">
                    {a.findingsGood}/{a.findingsTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function Sources({ locale }: { locale: AppLocale }) {
  return (
    <section aria-labelledby="incident-sources" className="rounded-md border border-border p-4 text-start">
      <h2 id="incident-sources" className="text-base font-semibold text-text-primary">
        {pick(COPY.sourcesHeading, locale)}
      </h2>
      <p className="mt-1 text-xs text-text-muted">{pick(COPY.sourcesNote, locale)}</p>
      <ul className="mt-3 list-disc space-y-1 ps-5 text-sm">
        <li>
          <a href={SOURCE_URLS.s1} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            {pick(COPY.source1, locale)}
          </a>
        </li>
        <li>
          <a href={SOURCE_URLS.s2} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            {pick(COPY.source2, locale)}
          </a>
        </li>
      </ul>
    </section>
  );
}
