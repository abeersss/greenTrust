import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { SiteScoreChecker } from "@/components/free-tools/site-score-checker";
import { Badge } from "@/components/ui/badge";
import { buildMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/site/json-ld";
import { breadcrumbSchema, webApplicationSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Mail, Lock, ShieldCheck, Globe, MessageSquareWarning, Info } from "lucide-react";

/**
 * SiteScore announcement (2026-12-05, CEO instruction): a free,
 * look-only website security grade for any company, in English and
 * Arabic. Live since 2026-12-05 (CEO approved launch); the checks run
 * in app/api/site-score with the CEO's security rules. The disclaimer is required by the CEO and states the
 * look-only limits: public information only, no port scanning, no
 * password testing, guidance not a guarantee.
 */
const C = {
  title: { en: "SiteScore: a free security grade for any website", ar: "SiteScore: تقييم أمني مجاني لأي موقع" },
  kicker: { en: "Free for everyone · New", ar: "مجاني للجميع · جديد" },
  intro: {
    en: "Type any company's website and get a one-page grade in seconds, in English or Arabic, with plain advice on what to fix first.",
    ar: "اكتب موقع أي شركة واحصل خلال ثوانٍ على تقييم من صفحة واحدة، بالعربية أو الإنجليزية، مع نصائح واضحة بما يجب إصلاحه أولًا.",
  },
  checksHeading: { en: "What SiteScore checks", ar: "ما الذي يفحصه SiteScore" },
  checks: [
    {
      icon: Mail,
      t: { en: "Email protection", ar: "حماية البريد الإلكتروني" },
      b: {
        en: "Whether the company's public email records stop scammers from sending email in its name (SPF, DKIM and DMARC).",
        ar: "هل تمنع سجلات البريد العامة للشركة المحتالين من إرسال رسائل باسمها (SPF وDKIM وDMARC).",
      },
    },
    {
      icon: Lock,
      t: { en: "The padlock", ar: "القفل الأمني" },
      b: {
        en: "Whether the website's certificate is valid, up to date and set up correctly.",
        ar: "هل شهادة الموقع صالحة ومحدّثة ومضبوطة بشكل صحيح.",
      },
    },
    {
      icon: ShieldCheck,
      t: { en: "Browser security settings", ar: "إعدادات الأمان في المتصفح" },
      b: {
        en: "The protections the website already sends to every visitor's browser.",
        ar: "وسائل الحماية التي يرسلها الموقع أصلًا إلى متصفح كل زائر.",
      },
    },
    {
      icon: Globe,
      t: { en: "Domain basics", ar: "أساسيات النطاق" },
      b: {
        en: "Simple hygiene that anyone can look up, such as when the domain expires.",
        ar: "أساسيات يمكن لأي شخص الاطلاع عليها، مثل موعد انتهاء النطاق.",
      },
    },
  ],
  sourcesHeading: { en: "What SiteScore uses, and why it is legal", ar: "ما الذي يستخدمه SiteScore، ولماذا هو قانوني" },
  sourcesIntro: {
    en: "Only open, public sources that anyone can check themselves:",
    ar: "مصادر عامة ومفتوحة فقط، يمكن لأي شخص التحقق منها بنفسه:",
  },
  sources: [
    {
      en: "Public DNS: the same address-book lookups every email server makes, to read the company's published email records.",
      ar: "نظام أسماء النطاقات العام (DNS): نفس الاستعلامات التي يجريها أي خادم بريد، لقراءة سجلات البريد المنشورة للشركة.",
    },
    {
      en: "One normal visit to the homepage, like any browser, to read the certificate and the security settings the site sends.",
      ar: "زيارة عادية واحدة للصفحة الرئيسية، كأي متصفح، لقراءة الشهادة وإعدادات الأمان التي يرسلها الموقع.",
    },
    {
      en: "Public domain registry records (RDAP, the modern WHOIS), for dates such as when the domain expires.",
      ar: "سجلات تسجيل النطاقات العامة (RDAP، النسخة الحديثة من WHOIS)، لمعرفة تواريخ مثل موعد انتهاء النطاق.",
    },
  ],
  sourcesNote: {
    en: "We do not use port scanners or internet-scanning services, and we never send attack or test traffic to any website.",
    ar: "لا نستخدم أدوات فحص المنافذ أو خدمات مسح الإنترنت، ولا نرسل أبدًا أي حركة هجوم أو اختبار إلى أي موقع.",
  },
  alsoHeading: { en: "Also coming: “Is this a scam?”", ar: "قريبًا أيضًا: «هل هذه رسالة احتيال؟»" },
  alsoBody: {
    en: "Paste a suspicious SMS, WhatsApp message or email in English or Arabic and get a plain answer: how likely it is to be a scam, why, and what to do next.",
    ar: "الصق رسالة نصية أو رسالة واتساب أو بريدًا مريبًا بالعربية أو الإنجليزية، واحصل على إجابة واضحة: ما احتمال أن تكون احتيالًا، ولماذا، وماذا تفعل بعدها.",
  },
  notifyHeading: { en: "Be the first to try it", ar: "كن أول من يجرّبه" },
  notifyBody: {
    en: "Leave your email and we will tell you when SiteScore opens.",
    ar: "اترك بريدك الإلكتروني وسنخبرك عند إطلاق SiteScore.",
  },
  disclaimerHeading: { en: "Disclaimer", ar: "إخلاء مسؤولية" },
  disclaimer: [
    {
      en: "SiteScore only reads information that a website already makes public to every visitor. It does not scan ports, test passwords, or try to break into or disrupt any system.",
      ar: "يقرأ SiteScore فقط المعلومات التي يعرضها الموقع علنًا لكل زائر، ولا يفحص المنافذ ولا يجرّب كلمات المرور ولا يحاول اختراق أي نظام أو تعطيله.",
    },
    {
      en: "A score covers only what is visible from outside. It is not a full security assessment, an audit or a certification, and a good grade does not mean a company is secure.",
      ar: "يغطي التقييم ما يظهر من الخارج فقط، وليس تقييمًا أمنيًا شاملًا أو تدقيقًا أو شهادة، والدرجة الجيدة لا تعني أن الشركة آمنة.",
    },
    {
      en: "Only check websites you own or have a legitimate reason to look at. You are responsible for how you use the results.",
      ar: "افحص فقط المواقع التي تملكها أو لديك سبب مشروع للاطلاع عليها، وأنت مسؤول عن طريقة استخدامك للنتائج.",
    },
    {
      en: "Results, including from the scam checker, are guidance provided as is, without any guarantee. Always confirm with the company or your bank through an official channel before acting.",
      ar: "النتائج، ومنها نتائج فاحص رسائل الاحتيال، إرشادية وتُقدَّم كما هي دون أي ضمان. تحقّق دائمًا من الشركة أو البنك عبر قناة رسمية قبل اتخاذ أي إجراء.",
    },
    {
      en: "We do not store the websites you check or publish any results.",
      ar: "لا نحتفظ بالمواقع التي تفحصها ولا ننشر أي نتائج.",
    },
  ],
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  return buildMetadata({
    locale,
    path: "free-tools/site-score",
    title: `${C.title[l]} | CyberAbeer`,
    description: C.intro[l],
  });
}

export default async function SiteScorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <div data-brand="greentrust" className="mx-auto max-w-3xl px-4 py-12 tablet:px-6">
      <PageViewTracker event="tool_viewed" props={{ locale: l, tool: "site-score" }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [
            { name: tNav("freeTools"), path: "free-tools" },
            { name: "SiteScore", path: "free-tools/site-score" },
          ]),
          webApplicationSchema({
            locale: l,
            path: "free-tools/site-score",
            name: "SiteScore",
            description: C.intro[l],
            category: "SecurityApplication",
          }),
        ]}
      />
      <SiteBreadcrumb
        items={[
          { label: tNav("home"), href: "/" },
          { label: tNav("freeTools"), href: "/free-tools" },
          { label: "SiteScore" },
        ]}
      />

      <header className="mt-6 text-center">
        <Badge variant="primary">{C.kicker[l]}</Badge>
        <h1 className="mt-4 font-display text-3xl font-bold text-text-primary tablet:text-4xl">{C.title[l]}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-text-secondary">{C.intro[l]}</p>
      </header>

      <div className="mt-10">
        <SiteScoreChecker locale={l} />
      </div>

      <section aria-labelledby="ss-checks" className="mt-12">
        <h2 id="ss-checks" className="font-display text-xl font-semibold text-text-primary">
          {C.checksHeading[l]}
        </h2>
        <div className="mt-5 grid gap-4 tablet:grid-cols-2">
          {C.checks.map(({ icon: Icon, t, b }) => (
            <div key={t.en} className="rounded-lg border border-border bg-surface p-5">
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-text-primary">{t[l]}</h3>
              <p className="mt-1 text-sm text-text-secondary">{b[l]}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="ss-sources" className="mt-10">
        <h2 id="ss-sources" className="font-display text-xl font-semibold text-text-primary">
          {C.sourcesHeading[l]}
        </h2>
        <p className="mt-2 text-text-secondary">{C.sourcesIntro[l]}</p>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-text-secondary">
          {C.sources.map((x) => (
            <li key={x.en}>{x[l]}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-medium text-text-primary">{C.sourcesNote[l]}</p>
      </section>

      <section className="mt-10 rounded-lg border border-border bg-surface-raised p-6">
        <MessageSquareWarning className="h-6 w-6 text-primary" aria-hidden="true" />
        <h2 className="mt-3 font-display text-xl font-semibold text-text-primary">{C.alsoHeading[l]}</h2>
        <p className="mt-2 text-text-secondary">{C.alsoBody[l]}</p>
      </section>


      <section aria-labelledby="ss-disclaimer" className="mt-10 rounded-lg border border-border bg-surface p-6">
        <h2 id="ss-disclaimer" className="flex items-center gap-2 font-semibold text-text-primary">
          <Info className="h-5 w-5" aria-hidden="true" />
          {C.disclaimerHeading[l]}
        </h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-text-secondary">
          {C.disclaimer.map((d) => (
            <li key={d.en}>{d[l]}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
