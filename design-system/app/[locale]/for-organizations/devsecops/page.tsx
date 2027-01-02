import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { JsonLd } from "@/components/site/json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, learningResourceSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { DevSecOpsLoop } from "@/components/devsecops/devsecops-loop";
import { ArrowRight, GraduationCap, ClipboardCheck, FileText, ListChecks } from "lucide-react";

/**
 * DevSecOps practical guide (2026-12-05, CEO instruction): what
 * DevSecOps is, how a software company applies it step by step, and
 * what CyberAbeer actually offers today. "How we help" lists only
 * services CyberAbeer delivers now (training, assessment, policies
 * and standards, evidence tracking); it does not offer to run a
 * client's pipeline or tools.
 */
type B = { en: string; ar: string };

const TITLE: B = {
  en: "DevSecOps: a practical guide for software companies",
  ar: "DevSecOps: دليل عملي لشركات البرمجيات",
};
const DESC: B = {
  en: "What DevSecOps means, how a development company can build security into every stage of delivery, the first 90 days, the standards to follow, and how CyberAbeer can help. In English and Arabic.",
  ar: "ما معنى DevSecOps، وكيف تدمج شركة البرمجيات الأمن في كل مرحلة من مراحل التطوير، وما الذي تفعله في أول 90 يومًا، والمعايير التي تتبعها، وكيف تساعدك CyberAbeer. بالعربية والإنجليزية.",
};

/** Search-result description: kept at 155 characters or less so Google does not cut it off. DESC stays the on-page intro. */
const META_DESC: B = {
  en: "What DevSecOps means for a software company: security in every delivery stage, the first 90 days, the standards to follow, and how CyberAbeer can help.",
  ar: "ما معنى DevSecOps لشركات البرمجيات: الأمن في كل مرحلة من مراحل التطوير، وخطة أول 90 يومًا، والمعايير التي تتبعها، وكيف تساعدك CyberAbeer.",
};

const WHAT: B = {
  en: "DevSecOps means security is part of everyone's daily work in building software, not a final check before release. Developers, security and operations share responsibility, and most checks run automatically every time code changes. The goal is simple: find problems early, when they are cheap and quick to fix, and ship safely without slowing down.",
  ar: "يعني DevSecOps أن يكون الأمن جزءًا من العمل اليومي لكل من يبني البرمجيات، لا فحصًا أخيرًا قبل الإطلاق. يتشارك المطورون وفريق الأمن وفريق التشغيل المسؤولية، وتعمل أغلب الفحوصات تلقائيًا مع كل تغيير في الشيفرة. والهدف بسيط: اكتشاف المشكلات مبكرًا حين يكون إصلاحها أسرع وأقل كلفة، والإطلاق بأمان دون إبطاء العمل.",
};

const STAGES: { t: B; b: B }[] = [
  {
    t: { en: "1. Plan", ar: "١. التخطيط" },
    b: {
      en: "Write security requirements into user stories. Run a short threat-modelling session for new features: what could go wrong, and what stops it.",
      ar: "أدرج متطلبات الأمن في قصص المستخدم، وعقد جلسة قصيرة لنمذجة التهديدات لكل ميزة جديدة: ما الذي قد يحدث، وما الذي يمنعه.",
    },
  },
  {
    t: { en: "2. Code", ar: "٢. كتابة الشيفرة" },
    b: {
      en: "Secure coding standards, peer review on every change, and a secret scanner that stops passwords and API keys from reaching the repository.",
      ar: "معايير للبرمجة الآمنة، ومراجعة من زميل لكل تغيير، وأداة تمنع وصول كلمات المرور ومفاتيح الربط البرمجي إلى المستودع.",
    },
  },
  {
    t: { en: "3. Build", ar: "٣. البناء" },
    b: {
      en: "Automatic code scanning (SAST) and open-source dependency checks (SCA) in the pipeline. Produce a software bill of materials (SBOM) for every release.",
      ar: "فحص تلقائي للشيفرة (SAST) وفحص للمكتبات مفتوحة المصدر (SCA) ضمن خط البناء، وإصدار قائمة مكوّنات البرمجيات (SBOM) مع كل إصدار.",
    },
  },
  {
    t: { en: "4. Test", ar: "٤. الاختبار" },
    b: {
      en: "Scan the running application (DAST) in a test environment and check infrastructure-as-code and container images before deployment.",
      ar: "فحص التطبيق أثناء تشغيله (DAST) في بيئة الاختبار، وفحص ملفات البنية التحتية كشيفرة وصور الحاويات قبل النشر.",
    },
  },
  {
    t: { en: "5. Release", ar: "٥. الإطلاق" },
    b: {
      en: "Clear release gates: no critical findings open without a recorded, approved exception. Sign build artefacts so you know what you ship.",
      ar: "بوابات إطلاق واضحة: لا تُترك ثغرة حرجة مفتوحة دون استثناء موثّق ومعتمد، مع توقيع مخرجات البناء لتعرف بالضبط ما الذي تطلقه.",
    },
  },
  {
    t: { en: "6. Operate and monitor", ar: "٦. التشغيل والمراقبة" },
    b: {
      en: "Logging and alerting, a tested incident-response plan, and a fast path to patch new vulnerabilities in libraries you already use.",
      ar: "سجلات وتنبيهات، وخطة مجرّبة للاستجابة للحوادث، ومسار سريع لترقيع الثغرات الجديدة في المكتبات التي تستخدمها بالفعل.",
    },
  },
];

const DAYS: { t: B; b: B }[] = [
  {
    t: { en: "Days 1 to 30: see where you stand", ar: "الأيام ١ إلى ٣٠: اعرف موقعك" },
    b: {
      en: "List your applications, repositories and pipelines. Name an owner for each. Turn on secret scanning and dependency checks, which are quick wins. Agree on a short secure coding standard.",
      ar: "اجمع قائمة بتطبيقاتك ومستودعاتك وخطوط البناء، وحدّد مسؤولًا لكل منها. فعّل فحص الأسرار وفحص المكتبات، فهي مكاسب سريعة. واتفقوا على معيار مختصر للبرمجة الآمنة.",
    },
  },
  {
    t: { en: "Days 31 to 60: automate the basics", ar: "الأيام ٣١ إلى ٦٠: أتمتة الأساسيات" },
    b: {
      en: "Add code scanning to the pipeline in report-only mode first, then fix the most serious findings. Train developers on the OWASP Top 10 with hands-on exercises. Pick a security champion in each team.",
      ar: "أضف فحص الشيفرة إلى خط البناء في وضع التقارير أولًا، ثم عالج أخطر النتائج. درّب المطورين على قائمة OWASP Top 10 بتمارين عملية، واختر بطلًا للأمن في كل فريق.",
    },
  },
  {
    t: { en: "Days 61 to 90: set gates and measure", ar: "الأيام ٦١ إلى ٩٠: ضع البوابات وقِس النتائج" },
    b: {
      en: "Switch on release gates for critical issues, add threat modelling for new features, and start tracking a few numbers: time to fix critical findings, share of repositories scanned, and open exceptions.",
      ar: "فعّل بوابات الإطلاق للثغرات الحرجة، وأضف نمذجة التهديدات للميزات الجديدة، وابدأ بقياس أرقام قليلة: مدة إصلاح الثغرات الحرجة، ونسبة المستودعات المفحوصة، والاستثناءات المفتوحة.",
    },
  },
];

const STANDARDS: B[] = [
  {
    en: "NIST SP 800-218, the Secure Software Development Framework (SSDF)",
    ar: "NIST SP 800-218، إطار تطوير البرمجيات الآمنة (SSDF)",
  },
  {
    en: "ISO/IEC 27001:2022 Annex A controls 8.25 to 8.29 (secure development life cycle, application security requirements, secure architecture, secure coding, security testing)",
    ar: "ضوابط الملحق (أ) من ISO/IEC 27001:2022 من 8.25 إلى 8.29 (دورة حياة التطوير الآمن، ومتطلبات أمن التطبيقات، والمعمارية الآمنة، والبرمجة الآمنة، واختبار الأمن)",
  },
  { en: "OWASP SAMM, to measure and plan your maturity", ar: "OWASP SAMM، لقياس مستوى النضج والتخطيط له" },
  { en: "OWASP Top 10, for developer training", ar: "OWASP Top 10، لتدريب المطورين" },
];

const HELP: { icon: typeof GraduationCap; t: B; b: B }[] = [
  {
    icon: GraduationCap,
    t: { en: "Training", ar: "التدريب" },
    b: {
      en: "Bilingual, hands-on secure coding and DevSecOps training for developers, team leads and managers.",
      ar: "تدريب عملي بلغتين على البرمجة الآمنة وDevSecOps للمطورين وقادة الفرق والمديرين.",
    },
  },
  {
    icon: ClipboardCheck,
    t: { en: "DevSecOps assessment", ar: "تقييم DevSecOps" },
    b: {
      en: "A review of how you build and release software against NIST SSDF and ISO/IEC 27001, with a prioritised 90-day roadmap.",
      ar: "مراجعة لطريقة بناء برمجياتك وإطلاقها مقابل NIST SSDF وISO/IEC 27001، مع خارطة طريق مرتّبة حسب الأولوية لمدة 90 يومًا.",
    },
  },
  {
    icon: FileText,
    t: { en: "Policies and standards", ar: "السياسات والمعايير" },
    b: {
      en: "A secure development policy, secure coding standard and release-gate rules written for your teams, in English and Arabic.",
      ar: "سياسة للتطوير الآمن، ومعيار للبرمجة الآمنة، وقواعد لبوابات الإطلاق مكتوبة لفرقك بالعربية والإنجليزية.",
    },
  },
  {
    icon: ListChecks,
    t: { en: "Evidence for audits", ar: "أدلة جاهزة للتدقيق" },
    b: {
      en: "Track the secure development controls, owners and evidence in Aegis GRC, so you are ready when an auditor or customer asks.",
      ar: "تتبّع ضوابط التطوير الآمن ومسؤوليها وأدلتها في إيجيس GRC، لتكون جاهزًا حين يسألك المدقق أو العميل.",
    },
  },
];

const NOTE: B = {
  en: "We advise, train and assess. Your teams keep ownership of your code, pipelines and tools.",
  ar: "نحن نقدّم الاستشارة والتدريب والتقييم، وتبقى ملكية الشيفرة وخطوط البناء والأدوات لفرقك.",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  return buildMetadata({ locale, path: "for-organizations/devsecops", title: `${TITLE[l]} | CyberAbeer`, description: META_DESC[l] });
}

export default async function DevSecOpsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const h2 = "font-display text-2xl font-semibold text-text-primary";
  const L = (b: B) => b[l];

  return (
    <div data-brand="greentrust" className="mx-auto max-w-4xl px-4 py-12 tablet:px-6">
      <PageViewTracker event="page_view" props={{ locale: l, page: "devsecops" }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [
            { name: tNav("forOrganizations"), path: "for-organizations" },
            { name: "DevSecOps", path: "for-organizations/devsecops" },
          ]),
          learningResourceSchema({ locale: l, path: "for-organizations/devsecops", name: TITLE[l], description: DESC[l], isFree: true }),
        ]}
      />
      <SiteBreadcrumb
        items={[
          { label: tNav("home"), href: "/" },
          { label: tNav("forOrganizations"), href: "/for-organizations" },
          { label: "DevSecOps" },
        ]}
      />

      <header className="mt-6 flex flex-col items-center gap-6 tablet:flex-row tablet:items-end">
        <div className="flex-1">
          <Badge variant="primary">{l === "ar" ? "دليل عملي" : "Practical guide"}</Badge>
          <h1 className="mt-4 font-display text-3xl font-bold text-text-primary tablet:text-4xl">{L(TITLE)}</h1>
          <p className="mt-4 text-lg text-text-secondary">{L(DESC)}</p>
        </div>
      </header>

      <figure className="mt-8 overflow-hidden rounded-3xl shadow-lg">
        <DevSecOpsLoop locale={l === "ar" ? "ar" : "en"} />
        <figcaption className="sr-only">
          {l === "ar" ? "كل تغيير في الشيفرة يمر بالأمن في كل مرحلة." : "Every change passes through security at every stage."}
        </figcaption>
      </figure>

      <section className="mt-12" aria-labelledby="dso-what">
        <h2 id="dso-what" className={h2}>{l === "ar" ? "ما هو DevSecOps؟" : "What is DevSecOps?"}</h2>
        <p className="mt-3 text-text-secondary">{L(WHAT)}</p>
      </section>

      <section className="mt-12" aria-labelledby="dso-stages">
        <h2 id="dso-stages" className={h2}>
          {l === "ar" ? "الأمن في كل مرحلة من مراحل التطوير" : "Security at every stage of delivery"}
        </h2>
        <div className="mt-5 grid gap-4 tablet:grid-cols-2">
          {STAGES.map((s) => (
            <div key={s.t.en} className="rounded-lg border border-border bg-surface p-5">
              <h3 className="font-semibold text-text-primary">{L(s.t)}</h3>
              <p className="mt-1 text-sm text-text-secondary">{L(s.b)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="dso-90">
        <h2 id="dso-90" className={h2}>{l === "ar" ? "أول 90 يومًا" : "Your first 90 days"}</h2>
        <ol className="mt-5 space-y-4">
          {DAYS.map((d) => (
            <li key={d.t.en} className="rounded-lg border-s-4 border-primary bg-surface-raised p-5">
              <h3 className="font-semibold text-text-primary">{L(d.t)}</h3>
              <p className="mt-1 text-text-secondary">{L(d.b)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12" aria-labelledby="dso-std">
        <h2 id="dso-std" className={h2}>{l === "ar" ? "المعايير التي تتبعها" : "Standards to follow"}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-text-secondary">
          {STANDARDS.map((s) => (
            <li key={s.en}>{L(s)}</li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="dso-help">
        <h2 id="dso-help" className={h2}>{l === "ar" ? "كيف تساعدك CyberAbeer" : "How CyberAbeer can help"}</h2>
        <div className="mt-5 grid gap-4 tablet:grid-cols-2">
          {HELP.map(({ icon: Icon, t, b }) => (
            <div key={t.en} className="rounded-lg border border-border bg-surface p-5">
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-text-primary">{L(t)}</h3>
              <p className="mt-1 text-sm text-text-secondary">{L(b)}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-text-muted">{L(NOTE)}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/contact" className="plausible-event-name=DevSecOps+Contact">
              {l === "ar" ? "تحدّث مع د. عبير" : "Talk to Dr. Abeer"}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/aegis">{l === "ar" ? "تعرّف على إيجيس GRC" : "See Aegis GRC"}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
