import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Download, Server, ShieldCheck, Users, FileSpreadsheet, ListChecks, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { EnterpriseEnquiryForm } from "@/components/forms/enterprise-enquiry-form";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { Link } from "@/lib/i18n/navigation";

/**
 * Aegis GRC buyer journey: one page where an organization can understand
 * what Aegis does today and ask for a live demo or a paid pilot.
 *
 * Every capability listed here is classed "verified" in the CyberAbeer
 * claims register (tested on the downloadable build, 2026-12-03). Planned
 * capabilities (e.g. national control libraries) and any price,
 * certification or compliance outcome are deliberately NOT stated.
 * Requests go through the existing enterprise enquiry action, with
 * `use_case` set to "aegis-demo" or "aegis-pilot".
 */

const copy = {
  en: {
    seoTitle: "Aegis GRC: ISO 27001 and ISO 42001 compliance tool, free for 180 days | CyberAbeer",
    seoDescription:
      "Aegis GRC is a self-hosted GRC tool with all ISO/IEC 27001:2022 and ISO/IEC 42001:2023 Annex A controls. Free for 180 days. Book a live demo or scope a pilot.",
    crumb: "Aegis GRC",
    kicker: "Aegis GRC",
    title: "Run governance, risk and compliance in your own environment",
    subtitle:
      "Aegis GRC is a self-hosted GRC platform from CyberAbeer. Book a live demo, or scope a paid pilot with Dr. Abeer Alshammari around one workflow your team needs to run.",
    ctaDemo: "Request a demo",
    ctaDownload: "Start the free 180-day evaluation",
    whatHeading: "What Aegis does today",
    features: [
      { icon: "server", title: "Runs in your environment", body: "A self-hosted app with its own local database. Your data stays with you." },
      { icon: "list", title: "ISO/IEC 27001:2022 Annex A", body: "All 93 Annex A controls pre-loaded, to track applicability, status, owners and evidence." },
      { icon: "list", title: "ISO/IEC 42001:2023 Annex A", body: "All 38 AI management controls pre-loaded, by number and short title, with status, owner, evidence and the AI systems each control covers." },
      { icon: "shield", title: "Connected registers", body: "Policies, risks, audits and findings, business continuity, compliance obligations, configuration and monitoring." },
      { icon: "users", title: "Role-based access", body: "Administrator, external auditor and read-only roles, with an internal audit log of changes." },
      { icon: "sheet", title: "Excel export", body: "Export any register, or every register in one workbook." },
      { icon: "spark", title: "Policy gap checks", body: "Offline policy gap checks, with an optional connection to your own AI provider." },
    ],
    optionsHeading: "Two ways to start",
    demoTitle: "Live demo",
    demoBody: "A short online walkthrough of Aegis using sample data, focused on the workflow you care about.",
    pilotTitle: "Paid pilot",
    pilotBody:
      "A fixed-scope engagement in your own environment, built around one measurable workflow. Scope, timeline and price are agreed with you before anything starts.",
    formHeading: "Request a demo or a pilot",
    formBody: "Tell us about your organization and what you want Aegis to help with.",
    legend: "What would you like?",
    optDemo: "A live demo",
    optDemoDesc: "Online walkthrough with sample data",
    optPilot: "A paid pilot conversation",
    optPilotDesc: "Scope a pilot in your environment",
    messageLabel: "What do you want to manage in Aegis?",
    messageHint: "For example: our ISO 27001 Statement of Applicability, our risk register, or audit findings.",
    submit: "Send request",
    successTitle: "Thank you, your request has been received.",
    successBody: "We will reply by email from info@cyberabeer.com to arrange the next step.",
    note: "This starts a conversation, not a purchase. There is no obligation.",
    freeNote: "Prefer to explore first? Download Aegis and use every feature free for 180 days. After that it becomes read-only until you add a licence, and your data stays safe.",
  },
  ar: {
    seoTitle: "Aegis GRC: أداة امتثال ISO 27001 وISO 42001 مجانًا لمدة 180 يومًا | CyberAbeer",
    seoDescription:
      "شاهد منصة Aegis GRC لإدارة الحوكمة والمخاطر والالتزام في عرض توضيحي مباشر، أو حدّد نطاق تجربة مدفوعة تعمل داخل بيئتك.",
    crumb: "Aegis GRC",
    kicker: "Aegis GRC",
    title: "أدِر الحوكمة والمخاطر والالتزام داخل بيئتك",
    subtitle:
      "Aegis GRC منصة مستضافة ذاتيًا من CyberAbeer. احجز عرضًا توضيحيًا مباشرًا، أو حدّد مع د. عبير الشمري نطاق تجربة مدفوعة حول إجراء عمل واحد يحتاجه فريقك.",
    ctaDemo: "اطلب عرضًا توضيحيًا",
    ctaDownload: "ابدأ التجربة المجانية لمدة 180 يومًا",
    whatHeading: "ما الذي تقدمه Aegis اليوم",
    features: [
      { icon: "server", title: "تعمل داخل بيئتك", body: "تطبيق مستضاف ذاتيًا بقاعدة بيانات محلية، فتبقى بياناتك لديك." },
      { icon: "list", title: "ضوابط الملحق (أ) من ISO/IEC 27001:2022", body: "جميع الضوابط الـ 93 محمّلة مسبقًا لتتبّع الانطباق والحالة والمسؤولين والأدلة." },
      { icon: "list", title: "ضوابط الملحق (أ) من ISO/IEC 42001:2023", body: "جميع ضوابط إدارة الذكاء الاصطناعي الـ 38 محمّلة مسبقًا برقمها وعنوانها المختصر، مع الحالة والمسؤول والأدلة وأنظمة الذكاء الاصطناعي التي يغطيها كل ضابط." },
      { icon: "shield", title: "سجلات مترابطة", body: "السياسات والمخاطر والتدقيقات والملاحظات واستمرارية الأعمال والالتزامات والإعدادات والمراقبة." },
      { icon: "users", title: "صلاحيات حسب الدور", body: "أدوار المسؤول والمدقق الخارجي والقراءة فقط، مع سجل داخلي للتغييرات." },
      { icon: "sheet", title: "تصدير إلى Excel", body: "صدّر أي سجل منفردًا، أو جميع السجلات في ملف واحد." },
      { icon: "spark", title: "فحص فجوات السياسات", body: "فحص فجوات السياسات دون اتصال، مع إمكانية الربط بمزوّد الذكاء الاصطناعي الخاص بك." },
    ],
    optionsHeading: "طريقتان للبدء",
    demoTitle: "عرض توضيحي مباشر",
    demoBody: "جولة قصيرة عبر الإنترنت في Aegis باستخدام بيانات تجريبية، تركّز على ما يهمّ فريقك.",
    pilotTitle: "تجربة مدفوعة",
    pilotBody:
      "ارتباط محدد النطاق داخل بيئتك، مبني حول إجراء عمل واحد قابل للقياس. يُتّفق معك على النطاق والمدة والسعر قبل البدء.",
    formHeading: "اطلب عرضًا توضيحيًا أو تجربة",
    formBody: "أخبرنا عن مؤسستك وما تريد أن تساعدك فيه Aegis.",
    legend: "ماذا تفضّل؟",
    optDemo: "عرض توضيحي مباشر",
    optDemoDesc: "جولة عبر الإنترنت ببيانات تجريبية",
    optPilot: "نقاش حول تجربة مدفوعة",
    optPilotDesc: "تحديد نطاق تجربة داخل بيئتك",
    messageLabel: "ما الذي تريد إدارته في Aegis؟",
    messageHint: "مثل: بيان الانطباق لمعيار ISO 27001، أو سجل المخاطر، أو ملاحظات التدقيق.",
    submit: "أرسل الطلب",
    successTitle: "شكرًا لك، تم استلام طلبك.",
    successBody: "سنرد عليك عبر البريد الإلكتروني من info@cyberabeer.com لترتيب الخطوة التالية.",
    note: "هذا بداية حوار وليس عملية شراء، ولا يترتب عليه أي التزام.",
    freeNote: "تفضّل الاستكشاف أولًا؟ حمّل Aegis واستخدم جميع الميزات مجانًا لمدة 180 يومًا، ثم تصبح للقراءة فقط حتى تضيف الترخيص، وتبقى بياناتك محفوظة.",
  },
} as const;

const icons = {
  server: Server,
  list: ListChecks,
  shield: ShieldCheck,
  users: Users,
  sheet: FileSpreadsheet,
  spark: Sparkles,
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const c = copy[locale as AppLocale];
  return buildMetadata({ locale, path: "aegis", title: c.seoTitle, description: c.seoDescription });
}

export default async function AegisPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const c = copy[l];
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <div>
      <PageViewTracker event="aegis_page_viewed" props={{ locale: l }} />
      <JsonLd data={breadcrumbSchema(l, [{ name: c.crumb, path: "aegis" }])} />

      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: c.crumb }]} />
      </div>

      <section className="mx-auto max-w-4xl px-4 py-12 text-center tablet:py-16">
        {/* Aegis GRC wordmark (Cinzel): the A crossbar is a gold check, the I is a gold pillar. Teal #0F4C5C + gold #C9A227. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/aegis/aegis-grc-wordmark.svg"
          alt="Aegis GRC"
          width={329}
          height={132}
          className="mx-auto mb-6 h-20 w-auto tablet:h-24 dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/aegis/aegis-grc-wordmark-on-dark.svg"
          alt="Aegis GRC"
          width={329}
          height={132}
          className="mx-auto mb-6 hidden h-20 w-auto tablet:h-24 dark:block"
        />
        <Badge variant="primary" className="mb-4">
          {c.kicker}
        </Badge>
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-5xl">{c.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-text-secondary">{c.subtitle}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 tablet:flex-row">
          <Button asChild size="lg">
            <a href="#request-aegis">
              {c.ctaDemo}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={`/api/download?file=CyberAbeer_Aegis_GRC_Platform.zip&l=${l}&next=${encodeURIComponent(`/${l}/aegis`)}`}>
              <Download className="h-4 w-4" aria-hidden="true" />
              {c.ctaDownload}
            </a>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 tablet:px-6" aria-labelledby="aegis-what">
        <h2 id="aegis-what" className="text-center font-display text-xl font-semibold text-text-primary">
          {c.whatHeading}
        </h2>
        <ul className="mt-8 grid gap-4 tablet:grid-cols-2 desktop:grid-cols-3">
          {c.features.map((f) => {
            const Icon = icons[f.icon];
            return (
              <li key={f.title} className="rounded-lg border border-border bg-surface-raised p-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-primary-50 text-primary-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-semibold text-text-primary">{f.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{f.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 tablet:px-6" aria-labelledby="aegis-options">
        <h2 id="aegis-options" className="text-center font-display text-xl font-semibold text-text-primary">
          {c.optionsHeading}
        </h2>
        <div className="mt-6 grid gap-4 tablet:grid-cols-2">
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-text-primary">{c.demoTitle}</h3>
            <p className="mt-1 text-sm text-text-secondary">{c.demoBody}</p>
          </div>
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-text-primary">{c.pilotTitle}</h3>
            <p className="mt-1 text-sm text-text-secondary">{c.pilotBody}</p>
          </div>
        </div>
      </section>

      <section id="request-aegis" className="mx-auto max-w-xl scroll-mt-24 px-4 py-12 tablet:px-6">
        <h2 className="text-center font-display text-2xl font-semibold text-text-primary">{c.formHeading}</h2>
        <p className="mt-2 text-center text-text-secondary">{c.formBody}</p>
        <div className="mt-8">
          <EnterpriseEnquiryForm
            locale={l}
            idPrefix="aegis"
            source="aegis"
            interestLegend={c.legend}
            interestOptions={[
              { value: "aegis-demo", label: c.optDemo, description: c.optDemoDesc },
              { value: "aegis-pilot", label: c.optPilot, description: c.optPilotDesc },
            ]}
            messageLabel={c.messageLabel}
            messageHint={c.messageHint}
            submitLabel={c.submit}
            successTitle={c.successTitle}
            successBody={c.successBody}
          />
        </div>
        <p className="mt-6 text-center text-xs text-text-muted">{c.note}</p>
        <p className="mt-2 text-center text-xs text-text-muted">
          {c.freeNote}{" "}
          <Link href="/free-tools" className="text-primary hover:underline">
            {tNav("freeTools")}
          </Link>
        </p>
      </section>
    </div>
  );
}
