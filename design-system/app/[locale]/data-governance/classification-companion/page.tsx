import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight, FileText, Tags, UserCheck, ShieldAlert, Users, ScrollText, Languages, Lock } from "lucide-react";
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
 * GreenTrust Classification Companion: announcement + demo/pilot request
 * page, modelled on the Aegis GRC buyer journey (app/[locale]/aegis).
 *
 * Every capability below is shown in the five-minute demo on the
 * Companion branch (PR #6, claude/data-classification-companion-7va9tz,
 * verified on Windows 11 on 2026-12-03 with 77 of 86 tests passing and
 * 9 skipped). The demo uses fictional files and SIMULATED Microsoft 365,
 * SharePoint and Purview. A live Microsoft 365 tenant has NOT been
 * validated yet, so the page says so plainly and offers a pilot in a
 * non-production tenant instead of claiming live integration. No price,
 * certification or compliance outcome is stated.
 *
 * Requests use the existing enterprise enquiry action with `use_case`
 * "companion-demo" or "companion-pilot" and source "classification-companion".
 */

const copy = {
  en: {
    seoTitle: "GreenTrust Classification Companion: request a demo | CyberAbeer",
    seoDescription:
      "A bilingual data-classification companion for Microsoft 365. It turns your approved policy into rules, proposes a level for each file with the clause behind it, and leaves every decision to a person.",
    crumbDg: "Data Governance",
    crumb: "Classification Companion",
    kicker: "New · GreenTrust AI",
    title: "Classify your data by your own policy, with a person deciding every label",
    subtitle:
      "The GreenTrust Classification Companion reads your approved classification policy, proposes a level for each file with the clause that supports it, and routes every decision to the right person. It never applies a label on its own.",
    ctaDemo: "Request a demo",
    ctaHub: "Data Governance resources",
    statusTitle: "Where it stands today",
    statusBody:
      "Live demos are available now, on fictional files with Microsoft 365, SharePoint and Purview simulated and labelled as simulated on screen. Connection to a real Microsoft 365 tenant is the next step, run as a pilot with your administrator in a non-production tenant.",
    whatHeading: "What the Companion does",
    features: [
      { icon: "policy", title: "Policy becomes rules", body: "Turns your approved written policy into rules, and flags unclear clauses, conflicts and Arabic/English mismatches before they are used." },
      { icon: "tags", title: "Reads existing labels", body: "Designed to read the Microsoft Purview sensitivity labels already on your files and map each one to a level in your policy." },
      { icon: "check", title: "A person decides", body: "Each file gets a proposed level and the clause behind it. A data owner confirms or overrides it. Nothing is labelled automatically." },
      { icon: "alert", title: "Downgrades need a reason", body: "Lowering a file's classification is caught and needs a written reason before it can go ahead." },
      { icon: "users", title: "Clear roles", body: "Admin, champion, steward, owner and auditor roles, so the right person reviews and nobody approves their own work." },
      { icon: "log", title: "Tamper-evident audit trail", body: "Every step goes into a hash-chained audit log that auditors can export as JSON or CSV." },
      { icon: "lang", title: "Arabic and English", body: "The whole interface, the review messages and the policy checks work in both languages." },
      { icon: "lock", title: "Privacy first", body: "Runs on your own machine. Read-only by design: it does not write to SharePoint." },
    ],
    optionsHeading: "Two ways to start",
    demoTitle: "Live demo",
    demoBody: "A short online walkthrough on fictional files: policy setup, a scan, a reviewer confirming and overriding, a blocked downgrade, and the audit log.",
    pilotTitle: "Pilot in a test tenant",
    pilotBody:
      "Your Microsoft 365 administrator runs the Companion with read-only access to selected sites in a non-production tenant. Credentials stay on your side. Scope, timeline and price are agreed with you before anything starts.",
    formHeading: "Request a demo or a pilot",
    formBody: "Tell us about your organization and the data you want to classify.",
    legend: "What would you like?",
    optDemo: "A live demo",
    optDemoDesc: "Online walkthrough with fictional data",
    optPilot: "A pilot conversation",
    optPilotDesc: "Plan a pilot in a non-production Microsoft 365 tenant",
    messageLabel: "What do you want to classify?",
    messageHint: "For example: HR files in SharePoint, finance reports, or board papers.",
    submit: "Send request",
    successTitle: "Thank you, your request has been received.",
    successBody: "We will reply by email from info@cyberabeer.com to arrange the next step.",
    note: "This starts a conversation, not a purchase. There is no obligation.",
    hubNote: "New to data classification? Start with the free guides in",
  },
  ar: {
    seoTitle: "رفيق تصنيف البيانات من GreenTrust: اطلب عرضًا توضيحيًا | CyberAbeer",
    seoDescription:
      "رفيق ثنائي اللغة لتصنيف البيانات في Microsoft 365. يحوّل سياستك المعتمدة إلى قواعد، ويقترح مستوى لكل ملف مع البند الذي يستند إليه، ويترك كل قرار لشخص مسؤول.",
    crumbDg: "حوكمة البيانات",
    crumb: "رفيق التصنيف",
    kicker: "جديد · GreenTrust AI",
    title: "صنّف بياناتك وفق سياستك أنت، ويبقى القرار في كل تصنيف بيد شخص مسؤول",
    subtitle:
      "يقرأ رفيق تصنيف البيانات من GreenTrust سياسة التصنيف المعتمدة لديك، ويقترح مستوى لكل ملف مع البند الذي يدعمه، ثم يحيل كل قرار إلى الشخص المناسب. ولا يضع أي تصنيف من تلقاء نفسه.",
    ctaDemo: "اطلب عرضًا توضيحيًا",
    ctaHub: "موارد حوكمة البيانات",
    statusTitle: "أين وصلنا اليوم",
    statusBody:
      "العروض التوضيحية المباشرة متاحة الآن على ملفات افتراضية، مع محاكاة Microsoft 365 وSharePoint وPurview وتوضيح ذلك على الشاشة. الخطوة التالية هي الربط ببيئة Microsoft 365 حقيقية، عبر تجربة مع مسؤول الأنظمة لديك في بيئة غير إنتاجية.",
    whatHeading: "ما الذي يقدمه الرفيق",
    features: [
      { icon: "policy", title: "السياسة تتحول إلى قواعد", body: "يحوّل سياستك المكتوبة والمعتمدة إلى قواعد، وينبّه إلى البنود غير الواضحة والمتعارضة والاختلاف بين النصين العربي والإنجليزي قبل استخدامها." },
      { icon: "tags", title: "يقرأ التصنيفات الحالية", body: "مصمَّم لقراءة تصنيفات الحساسية من Microsoft Purview الموجودة على ملفاتك، وربط كل منها بمستوى في سياستك." },
      { icon: "check", title: "القرار لشخص مسؤول", body: "يحصل كل ملف على مستوى مقترح والبند الذي يستند إليه، ويؤكده مالك البيانات أو يعدّله. لا شيء يُصنَّف تلقائيًا." },
      { icon: "alert", title: "خفض التصنيف يحتاج سببًا", body: "يُرصد أي خفض لمستوى تصنيف ملف، ولا يمر إلا بسبب مكتوب." },
      { icon: "users", title: "أدوار واضحة", body: "أدوار المسؤول والممثل والمشرف والمالك والمدقق، ليراجع الشخص المناسب ولا يعتمد أحد عمله بنفسه." },
      { icon: "log", title: "سجل تدقيق محمي من العبث", body: "تُسجَّل كل خطوة في سجل تدقيق مترابط بالتجزئة، يمكن للمدققين تصديره بصيغة JSON أو CSV." },
      { icon: "lang", title: "بالعربية والإنجليزية", body: "الواجهة كاملة ورسائل المراجعة وفحص السياسة تعمل باللغتين." },
      { icon: "lock", title: "الخصوصية أولًا", body: "يعمل على جهازك. وهو للقراءة فقط بطبيعته، فلا يكتب أي شيء في SharePoint." },
    ],
    optionsHeading: "طريقتان للبدء",
    demoTitle: "عرض توضيحي مباشر",
    demoBody: "جولة قصيرة عبر الإنترنت على ملفات افتراضية: إعداد السياسة، والفحص، ومراجع يؤكد ويعدّل، ومنع خفض تصنيف، وسجل التدقيق.",
    pilotTitle: "تجربة في بيئة اختبار",
    pilotBody:
      "يشغّل مسؤول Microsoft 365 لديك الرفيق بصلاحية قراءة فقط لمواقع محددة في بيئة غير إنتاجية، وتبقى بيانات الدخول لديك. يُتّفق معك على النطاق والمدة والسعر قبل البدء.",
    formHeading: "اطلب عرضًا توضيحيًا أو تجربة",
    formBody: "أخبرنا عن مؤسستك والبيانات التي تريد تصنيفها.",
    legend: "ماذا تفضّل؟",
    optDemo: "عرض توضيحي مباشر",
    optDemoDesc: "جولة عبر الإنترنت ببيانات افتراضية",
    optPilot: "نقاش حول تجربة",
    optPilotDesc: "التخطيط لتجربة في بيئة Microsoft 365 غير إنتاجية",
    messageLabel: "ما الذي تريد تصنيفه؟",
    messageHint: "مثل: ملفات الموارد البشرية في SharePoint، أو التقارير المالية، أو أوراق مجلس الإدارة.",
    submit: "أرسل الطلب",
    successTitle: "شكرًا لك، تم استلام طلبك.",
    successBody: "سنرد عليك عبر البريد الإلكتروني من info@cyberabeer.com لترتيب الخطوة التالية.",
    note: "هذا بداية حوار وليس عملية شراء، ولا يترتب عليه أي التزام.",
    hubNote: "جديد على تصنيف البيانات؟ ابدأ بالأدلة المجانية في",
  },
} as const;

const icons = {
  policy: FileText,
  tags: Tags,
  check: UserCheck,
  alert: ShieldAlert,
  users: Users,
  log: ScrollText,
  lang: Languages,
  lock: Lock,
} as const;

const PATH = "data-governance/classification-companion";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const c = copy[locale as AppLocale];
  return buildMetadata({ locale, path: PATH, title: c.seoTitle, description: c.seoDescription });
}

export default async function ClassificationCompanionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const c = copy[l];
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <div data-brand="greentrust">
      <PageViewTracker event="companion_page_viewed" props={{ locale: l }} />
      <JsonLd
        data={breadcrumbSchema(l, [
          { name: c.crumbDg, path: "data-governance" },
          { name: c.crumb, path: PATH },
        ])}
      />

      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb
          items={[
            { label: tNav("home"), href: "/" },
            { label: c.crumbDg, href: "/data-governance" },
            { label: c.crumb },
          ]}
        />
      </div>

      <section className="mx-auto max-w-4xl px-4 py-12 text-center tablet:py-16">
        <Badge variant="primary" className="mb-4">
          {c.kicker}
        </Badge>
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-5xl">{c.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-text-secondary">{c.subtitle}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 tablet:flex-row">
          <Button asChild size="lg">
            <a href="#request-companion">
              {c.ctaDemo}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/data-governance">{c.ctaHub}</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 tablet:px-6" aria-labelledby="companion-status">
        <div className="rounded-lg border border-primary-300 bg-surface-tint p-5">
          <h2 id="companion-status" className="font-semibold text-primary-700 dark:text-primary-300">
            {c.statusTitle}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">{c.statusBody}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 tablet:px-6" aria-labelledby="companion-what">
        <h2 id="companion-what" className="text-center font-display text-xl font-semibold text-text-primary">
          {c.whatHeading}
        </h2>
        <ul className="mt-8 grid gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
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

      <section className="mx-auto max-w-4xl px-4 py-8 tablet:px-6" aria-labelledby="companion-options">
        <h2 id="companion-options" className="text-center font-display text-xl font-semibold text-text-primary">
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

      <section id="request-companion" className="mx-auto max-w-xl scroll-mt-24 px-4 py-12 tablet:px-6">
        <h2 className="text-center font-display text-2xl font-semibold text-text-primary">{c.formHeading}</h2>
        <p className="mt-2 text-center text-text-secondary">{c.formBody}</p>
        <div className="mt-8">
          <EnterpriseEnquiryForm
            locale={l}
            idPrefix="companion"
            source="classification-companion"
            interestLegend={c.legend}
            interestOptions={[
              { value: "companion-demo", label: c.optDemo, description: c.optDemoDesc },
              { value: "companion-pilot", label: c.optPilot, description: c.optPilotDesc },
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
          {c.hubNote}{" "}
          <Link href="/data-governance" className="text-primary hover:underline">
            {c.crumbDg}
          </Link>
        </p>
      </section>
    </div>
  );
}
