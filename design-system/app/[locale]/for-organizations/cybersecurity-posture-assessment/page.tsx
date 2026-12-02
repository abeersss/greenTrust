import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { CyberPostureAssessment } from "@/components/organizational-tools/cybersecurity-posture-assessment";

const COPY = {
  en: {
    title: "Free Cybersecurity Posture Assessment | CyberAbeer",
    description:
      "Free 30-question cybersecurity maturity self-assessment across the six NIST CSF 2.0 functions. Get your score and priority gaps in about 10 minutes.",
    breadcrumb: "Cybersecurity Posture Assessment",
    forOrganizations: "For Organizations",
    home: "Home",
    h1: "Free Cybersecurity Posture Assessment (NIST CSF 2.0)",
    intro:
      "Answer 30 questions across the six NIST Cybersecurity Framework 2.0 functions to see how mature your organization's security program is and where to act first. It takes about 10 minutes and is free to use.",
    related: "Related resources",
    linkLabs: "Cybersecurity Decision Labs",
    linkQuickCheck: "AI Governance Quick Check",
    linkOrgs: "Cybersecurity services for organizations",
  },
  ar: {
    title: "تقييم النضج الأمني السيبراني المجاني | CyberAbeer",
    description:
      "تقييم ذاتي مجاني من 30 سؤالًا يغطي وظائف إطار NIST CSF 2.0 الست. اعرف درجة نضج مؤسستك والفجوات ذات الأولوية خلال 10 دقائق تقريبًا.",
    breadcrumb: "تقييم النضج الأمني السيبراني",
    forOrganizations: "للمؤسسات",
    home: "الرئيسية",
    h1: "تقييم النضج الأمني السيبراني المجاني (NIST CSF 2.0)",
    intro:
      "أجب عن 30 سؤالًا تغطي وظائف إطار الأمن السيبراني NIST CSF 2.0 الست لتعرف مدى نضج برنامج الأمن في مؤسستك وأين تبدأ أولًا. يستغرق التقييم نحو 10 دقائق وهو مجاني.",
    related: "موارد ذات صلة",
    linkLabs: "معامل قرار الأمن السيبراني",
    linkQuickCheck: "الفحص السريع لحوكمة الذكاء الاصطناعي",
    linkOrgs: "خدمات الأمن السيبراني للمؤسسات",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const c = COPY[locale as AppLocale];
  return buildMetadata({
    locale,
    path: "for-organizations/cybersecurity-posture-assessment",
    title: c.title,
    description: c.description,
  });
}

/**
 * Free web version of the paid "Cybersecurity Posture Assessment Tool"
 * ($47 on abeergrc.netlify.app) -- migrated per the founder's explicit
 * decision to make it free. Scoring, question text, and rating
 * thresholds are carried over verbatim from the source Excel workbook
 * (see lib/organizational-tools/cybersecurity-posture.ts for the full
 * provenance note).
 */
export default async function CyberPostureAssessmentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const c = COPY[l];

  return (
    <div>
      <PageViewTracker event="cyber_posture_assessment_viewed" props={{ locale: l }} />
      <JsonLd
        data={breadcrumbSchema(l, [
          { name: c.forOrganizations, path: "for-organizations" },
          { name: c.breadcrumb, path: "for-organizations/cybersecurity-posture-assessment" },
        ])}
      />
      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb
          items={[
            { label: c.home, href: "/" },
            { label: c.forOrganizations, href: "/for-organizations" },
            { label: c.breadcrumb },
          ]}
        />
      </div>
      <section className="mx-auto max-w-6xl px-4 py-12 tablet:px-6">
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-4xl">{c.h1}</h1>
        <p className="mt-3 max-w-3xl text-lg text-text-secondary">{c.intro}</p>
        <div className="mt-8">
          <CyberPostureAssessment locale={l} />
        </div>
        <nav aria-label={c.related} className="mt-12">
          <h2 className="font-display text-lg font-semibold text-text-primary">{c.related}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li>
              <Link href="/labs/decision-labs" className="font-medium text-primary hover:underline">
                {c.linkLabs}
              </Link>
            </li>
            <li>
              <Link href="/free-tools/ai-governance-quick-check" className="font-medium text-primary hover:underline">
                {c.linkQuickCheck}
              </Link>
            </li>
            <li>
              <Link href="/for-organizations" className="font-medium text-primary hover:underline">
                {c.linkOrgs}
              </Link>
            </li>
          </ul>
        </nav>
      </section>
    </div>
  );
}
