import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { TabletopExercise } from "@/components/tabletop/tabletop-exercise";
import { Badge } from "@/components/ui/badge";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { ClipboardCheck, Gauge, ListChecks, Users } from "lucide-react";

/**
 * Tabletop Exercise tool (2026-12-13, CEO request): a ready, free
 * tabletop exercise for any organisation size, sector and maturity level,
 * with six important scenarios, an assumptions walk-through, scored
 * decisions and a readiness score by NIST CSF 2.0 area. Built on NIST SP
 * 800-61r3, NIST SP 800-84 and CISA Tabletop Exercise Packages.
 */
const C = {
  title: { en: "Tabletop Exercise: test your incident readiness", ar: "تمرين المحاكاة المكتبي: اختبروا جاهزيتكم للحوادث" },
  short: { en: "Tabletop Exercise", ar: "تمرين المحاكاة" },
  kicker: { en: "Free for teams · New", ar: "مجاني للفرق · جديد" },
  intro: {
    en: "A ready-to-run, facilitator-led exercise for any company and any level. Pick a realistic scenario, walk your team through its assumptions, make decisions as the incident unfolds, and get a readiness score with the best practices to close your gaps.",
    ar: "تمرين جاهز يديره ميسّر، يناسب أي مؤسسة وأي مستوى. اختاروا سيناريو واقعيًا، وراجعوا افتراضاته مع فريقكم، واتخذوا القرارات مع تطور الحادثة، واحصلوا على درجة جاهزية مع أفضل الممارسات لسد الثغرات.",
  },
  howHeading: { en: "How it works", ar: "كيف يعمل" },
  how: [
    {
      icon: Users,
      t: { en: "Set up your team", ar: "جهّزوا فريقكم" },
      b: { en: "Choose your size, sector and level, from a first exercise to executive teams.", ar: "اختاروا الحجم والقطاع والمستوى، من التمرين الأول حتى فرق الإدارة التنفيذية." },
    },
    {
      icon: ListChecks,
      t: { en: "Check your assumptions", ar: "راجعوا افتراضاتكم" },
      b: { en: "Every plan rests on assumptions about backups, contacts and authority. Test them honestly.", ar: "كل خطة تقوم على افتراضات حول النسخ الاحتياطية وجهات الاتصال والصلاحيات. اختبروها بصدق." },
    },
    {
      icon: ClipboardCheck,
      t: { en: "Decide as it unfolds", ar: "قرّروا مع تطور الأحداث" },
      b: { en: "Timed updates, team decisions, instant feedback and discussion questions for the room.", ar: "مستجدات موقوتة، وقرارات جماعية، وتغذية راجعة فورية، وأسئلة للنقاش." },
    },
    {
      icon: Gauge,
      t: { en: "Get your readiness score", ar: "احصلوا على درجة الجاهزية" },
      b: { en: "A score by area, your priority gaps and best practices, ready to print as an after-action report.", ar: "درجة لكل مجال، والثغرات ذات الأولوية وأفضل الممارسات، جاهزة للطباعة كتقرير ما بعد التمرين." },
    },
  ],
  scenariosHeading: { en: "Six scenarios every organisation should rehearse", ar: "ستة سيناريوهات يجب أن تتدرب عليها كل مؤسسة" },
  scenarios: [
    { en: "Ransomware", ar: "الفدية الإلكترونية" },
    { en: "Payment fraud and deepfake voice", ar: "احتيال المدفوعات وتزييف الصوت" },
    { en: "Supplier breach", ar: "اختراق المورّد" },
    { en: "Leaked cloud key", ar: "تسريب مفتاح سحابي" },
    { en: "AI agent prompt injection", ar: "حقن التعليمات في وكلاء الذكاء الاصطناعي" },
    { en: "Insider and departing employee", ar: "مخاطر الموظفين والموظف المغادر" },
  ],
  basisHeading: { en: "Built on recognised best practice", ar: "مبني على أفضل الممارسات المعترف بها" },
  basis: [
    {
      en: "NIST SP 800-61 Revision 3 (April 2025): incident response as part of cybersecurity risk management under NIST CSF 2.0.",
      ar: "الإصدار الثالث من NIST SP 800-61 (أبريل 2025): الاستجابة للحوادث جزء من إدارة المخاطر السيبرانية وفق الإطار NIST CSF 2.0.",
    },
    {
      en: "NIST SP 800-84: guide to test, training and exercise programmes.",
      ar: "NIST SP 800-84: دليل برامج الاختبار والتدريب والتمارين.",
    },
    {
      en: "CISA Tabletop Exercise Packages: objectives, scenario updates, discussion questions and after-action review.",
      ar: "حزم تمارين المحاكاة من CISA: الأهداف، ومستجدات السيناريو، وأسئلة النقاش، ومراجعة ما بعد التمرين.",
    },
  ],
  disclaimer: {
    en: "This exercise is guidance for discussion, not an audit or certification. The score reflects your team's answers in one session. Check legal and regulatory duties with your own advisers.",
    ar: "هذا التمرين إرشادي للنقاش، وليس تدقيقًا أو شهادة. تعكس الدرجة إجابات فريقكم في جلسة واحدة. راجعوا الواجبات القانونية والرقابية مع مستشاريكم.",
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  return buildMetadata({
    locale,
    path: "for-organizations/tabletop-exercise",
    title: `${C.title[l]} | CyberAbeer`,
    description: C.intro[l].slice(0, 155),
  });
}

export default async function TabletopExercisePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 tablet:px-6">
      <PageViewTracker event="tool_viewed" props={{ locale: l, tool: "tabletop-exercise" }} />
      <JsonLd
        data={breadcrumbSchema(l, [
          { name: tNav("forOrganizations"), path: "for-organizations" },
          { name: C.short[l], path: "for-organizations/tabletop-exercise" },
        ])}
      />
      <div className="print:hidden">
        <SiteBreadcrumb
          items={[
            { label: tNav("home"), href: "/" },
            { label: tNav("forOrganizations"), href: "/for-organizations" },
            { label: C.short[l] },
          ]}
        />

        <header className="mt-6 text-center">
          <Badge variant="primary">{C.kicker[l]}</Badge>
          <h1 className="mt-4 font-display text-3xl font-bold text-text-primary tablet:text-4xl">{C.title[l]}</h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-text-secondary">{C.intro[l]}</p>
        </header>

        <section aria-labelledby="tt-how" className="mt-10">
          <h2 id="tt-how" className="sr-only">
            {C.howHeading[l]}
          </h2>
          <div className="grid grid-cols-2 gap-3 tablet:grid-cols-4 tablet:gap-4">
            {C.how.map(({ icon: Icon, t, b }) => (
              <div key={t.en} className="rounded-lg border border-border bg-surface p-4">
                <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                <h3 className="mt-2 font-semibold text-text-primary">{t[l]}</h3>
                <p className="mt-1 text-sm text-text-secondary">{b[l]}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-10">
        <TabletopExercise locale={l} />
      </div>

      <div className="print:hidden">
        <section aria-labelledby="tt-scen" className="mt-14">
          <h2 id="tt-scen" className="font-display text-xl font-semibold text-text-primary">
            {C.scenariosHeading[l]}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {C.scenarios.map((s) => (
              <li key={s.en} className="rounded-full border border-border bg-surface px-3 py-1 text-sm text-text-secondary">
                {s[l]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tt-basis" className="mt-10">
          <h2 id="tt-basis" className="font-display text-xl font-semibold text-text-primary">
            {C.basisHeading[l]}
          </h2>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-text-secondary">
            {C.basis.map((x) => (
              <li key={x.en}>{x[l]}</li>
            ))}
          </ul>
        </section>

        <p className="mt-10 rounded-lg border border-border bg-surface p-4 text-sm text-text-muted">{C.disclaimer[l]}</p>
      </div>
    </div>
  );
}
