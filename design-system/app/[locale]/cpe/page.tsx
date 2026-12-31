import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GraduationCap } from "lucide-react";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import { COURSE_PATH, COURSE_TITLE } from "@/lib/course/dap-course";
import {
  ALL_CTF,
  ALL_DECISION,
  CERT_DOMAINS,
  CERT_NAMES,
  COURSE_ALIGNMENT,
  COURSE_DAY_MAP,
  COURSE_HOURS,
  type CpeActivity,
} from "@/lib/cpe/alignment";

/**
 * CPE and certification alignment page (31 Dec 2026, Dr. Abeer). Every
 * rule stated here is in lib/cpe/alignment.ts with its source. No claim
 * of ISC2 or ISACA approval: learners self-report.
 */
const C = {
  title: { en: "CPE credits and certification alignment", ar: "ساعات CPE والتوافق مع الشهادات المهنية" },
  desc: {
    en: "How CISSP, CISM and CISA holders can report CyberAbeer training, Decision Labs and CTF challenges as CPE, and which exam domains each one practises.",
    ar: "كيف يسجّل حاملو شهادات CISSP وCISM وCISA تدريب CyberAbeer ومعامل القرار وتحديات CTF كساعات CPE، وأي مجالات الاختبار يتدرّب عليها كل منها.",
  },
  crumb: { en: "CPE credits", ar: "ساعات CPE" },
  intro: {
    en: "Every CyberAbeer course, Decision Lab and CTF challenge is security education mapped to the public CISSP, CISM and CISA exam outlines. If you hold one of these certifications, you can report the time you spend as continuing professional education (CPE).",
    ar: "كل دورة ومعمل قرار وتحدي CTF في CyberAbeer تعليم أمني مرتبط بالمخططات المعلنة لاختبارات CISSP وCISM وCISA. إذا كنت تحمل إحدى هذه الشهادات فيمكنك تسجيل الوقت الذي تقضيه كساعات تعليم مهني مستمر (CPE).",
  },
  howH: { en: "How to claim", ar: "كيف تسجّل الساعات" },
  isc2H: { en: "ISC2 (CISSP)", ar: "ISC2 (CISSP)" },
  isc2: [
    { en: "About one CPE credit per hour of learning, reported in steps of 0.25.", ar: "ساعة CPE واحدة تقريباً لكل ساعة تعلّم، وتُسجَّل بخطوات 0.25." },
    { en: "Choose Group A: the activity is tied to the domains of your credential.", ar: "اختر المجموعة A: النشاط مرتبط بمجالات شهادتك." },
    { en: "Submit it yourself in the ISC2 CPE portal and keep your proof in case of an audit.", ar: "سجّله بنفسك في بوابة CPE لدى ISC2 واحتفظ بالإثبات تحسباً للتدقيق." },
  ],
  isacaH: { en: "ISACA (CISM, CISA)", ar: "ISACA (CISM وCISA)" },
  isaca: [
    { en: "CPE equals the hours of active participation, reported in quarter-hour steps.", ar: "ساعات CPE تساوي ساعات المشاركة الفعلية، وتُسجَّل بخطوات ربع ساعة." },
    { en: "From 1 January 2027, at least 90 of your 120 CPEs per cycle must match your certification's exam domains. Use the table below to pick the right domain.", ar: "ابتداءً من 1 يناير 2027 يجب أن تطابق 90 ساعة على الأقل من أصل 120 في كل دورة مجالات اختبار شهادتك. استخدم الجدول أدناه لاختيار المجال المناسب." },
    { en: "Report it in your ISACA account and keep your proof in case of an audit.", ar: "سجّله في حسابك لدى ISACA واحتفظ بالإثبات تحسباً للتدقيق." },
  ],
  hoursH: { en: "How many hours", ar: "كم ساعة" },
  hours: {
    en: `The ${COURSE_TITLE.en} course is ${COURSE_HOURS} hours over five days: attending all of it can count as up to ${COURSE_HOURS} CPEs. For Decision Labs and CTF challenges, report the time you actually spend, including reading the debrief. Never round up.`,
    ar: `دورة «${COURSE_TITLE.ar}» مدتها ${COURSE_HOURS} ساعة على خمسة أيام: حضورها كاملة يمكن أن يُحتسب حتى ${COURSE_HOURS} ساعة CPE. أما معامل القرار وتحديات CTF فسجّل الوقت الذي تقضيه فعلاً، بما في ذلك قراءة الملخص الختامي، ولا تقرّب إلى الأعلى.`,
  },
  proofH: { en: "Your proof", ar: "الإثبات" },
  proof: {
    en: "Keep the date, the activity name and your time. CyberAbeer certificates (CTF completion and the AI Data Exposure Challenge) now list the CISSP, CISM and CISA domains they cover, and each has a public verification link.",
    ar: "احتفظ بالتاريخ واسم النشاط والوقت الذي قضيته. أصبحت شهادات CyberAbeer (إتمام تحديات CTF وتحدي تسرّب البيانات إلى الذكاء الاصطناعي) تذكر مجالات CISSP وCISM وCISA التي تغطيها، ولكل شهادة رابط تحقق عام.",
  },
  tableH: { en: "Domain alignment", ar: "التوافق مع المجالات" },
  activity: { en: "Activity", ar: "النشاط" },
  groups: {
    course: { en: "Course", ar: "الدورة" },
    days: { en: "Course days", ar: "أيام الدورة" },
    decision: { en: "Decision Labs", ar: "معامل القرار" },
    ctf: { en: "CTF challenges", ar: "تحديات CTF" },
  },
  day: { en: "Day", ar: "اليوم" },
  keyH: { en: "Domain names", ar: "أسماء المجالات" },
  disclaimer: {
    en: "CISSP is a registered mark of ISC2. CISM and CISA are registered marks of ISACA. CyberAbeer is not an ISC2 or ISACA CPE partner and this training is not endorsed by either. Domain names are used as learning references only. Each certification body decides what it accepts; check its current CPE policy before you report.",
    ar: "CISSP علامة مسجلة لمنظمة ISC2، وCISM وCISA علامتان مسجلتان لمنظمة ISACA. ليست CyberAbeer شريكاً معتمداً لساعات CPE لدى ISC2 أو ISACA، وهذا التدريب غير معتمد من أي منهما. تُستخدم أسماء المجالات كمراجع تعليمية فقط. كل جهة مانحة تقرر ما تقبله، فراجع سياسة CPE الحالية لديها قبل التسجيل.",
  },
  sources: { en: "Sources", ar: "المصادر" },
};

const SOURCES = [
  { title: "ISC2 CPE Handbook", href: "https://edge.sitecorecloud.io/internationf173-xmc4e73-prodbc0f-9660/media/Project/ISC2/Main/Media/documents/members/CPE---Handbook.pdf" },
  { title: "ISC2, CPE Partners", href: "https://www.isc2.org/members/cpe-partners" },
  { title: "ISACA, How to Earn CPE", href: "https://www.isaca.org/credentialing/how-to-earn-cpe" },
  { title: "ISACA, CPE Policy Changes for 2027", href: "https://www.isaca.org/credentialing/cpe-2027" },
  { title: "ISC2, CISSP Certification Exam Outline", href: "https://www.isc2.org/certifications/cissp/cissp-exam-outline" },
  { title: "ISACA, CISM Exam Content Outline", href: "https://www.isaca.org/credentialing/cism/cism-exam-content-outline" },
  { title: "ISACA, CISA Exam Content Outline", href: "https://www.isaca.org/credentialing/cisa/cisa-exam-content-outline" },
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({ locale, path: "cpe", title: `${C.title[locale]} | CyberAbeer`, description: C.desc[locale] });
}

type Row = { label: string; href?: string; a: Pick<CpeActivity, "CISSP" | "CISM" | "CISA"> };

export default async function CpePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });

  const sections: { h: string; rows: Row[] }[] = [
    { h: C.groups.course[l], rows: [{ label: COURSE_TITLE[l], href: COURSE_PATH, a: COURSE_ALIGNMENT }] },
    { h: C.groups.days[l], rows: Object.entries(COURSE_DAY_MAP).map(([d, a]) => ({ label: `${C.day[l]} ${d}`, href: `${COURSE_PATH}#day-${d}`, a })) },
    { h: C.groups.decision[l], rows: Object.values(ALL_DECISION).map((x) => ({ label: x.title[l], href: x.href, a: x })) },
    { h: C.groups.ctf[l], rows: Object.values(ALL_CTF).map((x) => ({ label: x.title[l], href: x.href, a: x })) },
  ];

  return (
    <div data-brand="labs">
      <JsonLd data={breadcrumbSchema(l, [{ name: tNav("labs"), path: "labs" }, { name: C.crumb[l], path: "cpe" }])} />
      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: tNav("labs"), href: "/labs" }, { label: C.crumb[l] }]} />
      </div>

      <section className="mx-auto max-w-4xl px-4 py-10 tablet:px-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <GraduationCap className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-4xl">{C.title[l]}</h1>
        <p className="mt-4 text-lg text-text-secondary">{C.intro[l]}</p>

        <h2 className="mt-10 font-display text-2xl font-semibold">{C.howH[l]}</h2>
        <div className="mt-4 grid gap-6 tablet:grid-cols-2">
          {[
            { h: C.isc2H[l], items: C.isc2 },
            { h: C.isacaH[l], items: C.isaca },
          ].map((b) => (
            <div key={b.h} className="rounded-card border border-border bg-surface p-6">
              <h3 className="font-display text-lg font-semibold">{b.h}</h3>
              <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-text-secondary">
                {b.items.map((i) => <li key={i.en}>{i[l]}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <h2 className="mt-10 font-display text-2xl font-semibold">{C.hoursH[l]}</h2>
        <p className="mt-3 text-text-secondary">{C.hours[l]}</p>
        <h2 className="mt-8 font-display text-2xl font-semibold">{C.proofH[l]}</h2>
        <p className="mt-3 text-text-secondary">{C.proof[l]}</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 tablet:px-6">
        <h2 className="font-display text-2xl font-semibold">{C.tableH[l]}</h2>
        <div className="mt-4 overflow-x-auto rounded-card border border-border" tabIndex={0} aria-label={C.tableH[l]}>
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead className="bg-surface-tint">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-semibold">{C.activity[l]}</th>
                {CERT_NAMES.map((c) => <th key={c} scope="col" className="px-4 py-3 text-start font-semibold" dir="ltr">{c}</th>)}
              </tr>
            </thead>
            {sections.map((s) => (
              <tbody key={s.h}>
                <tr className="border-t border-border bg-surface"><th scope="rowgroup" colSpan={4} className="px-4 pt-4 pb-1 text-start text-xs font-semibold uppercase tracking-wide text-text-muted">{s.h}</th></tr>
                {s.rows.map((r) => (
                  <tr key={r.label} className="border-t border-border">
                    <th scope="row" className="px-4 py-2.5 text-start font-medium">
                      {r.href ? <Link href={r.href} className="text-primary hover:underline">{r.label}</Link> : r.label}
                    </th>
                    {CERT_NAMES.map((c) => (
                      <td key={c} className="px-4 py-2.5">{r.a[c].map((d) => `D${d}`).join(", ")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <h2 className="mt-10 font-display text-xl font-semibold">{C.keyH[l]}</h2>
        <div className="mt-4 grid gap-6 tablet:grid-cols-3">
          {CERT_NAMES.map((c) => (
            <div key={c}>
              <h3 className="font-semibold" dir="ltr">{c} <span className="font-normal text-text-muted">({CERT_DOMAINS[c].body})</span></h3>
              <ol className="mt-2 space-y-1 text-sm text-text-secondary">
                {Object.entries(CERT_DOMAINS[c].domains).map(([n, d]) => <li key={n}>D{n}: {d[l]}</li>)}
              </ol>
            </div>
          ))}
        </div>

        <p className="mt-10 text-sm text-text-muted">{C.disclaimer[l]}</p>
        <h2 className="mt-6 text-sm font-semibold text-text-primary">{C.sources[l]}</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {SOURCES.map((s) => (
            <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-primary hover:underline">{s.title}</a></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
