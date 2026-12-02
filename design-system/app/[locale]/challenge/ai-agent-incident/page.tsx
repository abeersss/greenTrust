import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AiAgentIncidentLab } from "@/components/challenge/ai-agent-incident-lab";
import { JsonLd } from "@/components/site/json-ld";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, learningResourceSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";

const TITLE = {
  en: "AI Agent Incident Lab | CyberAbeer Decision Labs",
  ar: "مختبر حادثة وكيل الذكاء الاصطناعي | معامل قرار CyberAbeer",
};
const DESCRIPTION = {
  en: "A five-minute tabletop for security, data governance, and audit teams. An AI agent shares confidential supplier prices: contain it, preserve evidence, and separate facts from unknowns.",
  ar: "تمرين طاولة مدته خمس دقائق لفرق الأمن وحوكمة البيانات والتدقيق. وكيل ذكاء اصطناعي يشارك أسعار موردين سرية: احتوِ الحادثة واحفظ الأدلة وافصل الحقائق عن المجهول.",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "challenge/ai-agent-incident",
    title: locale === "ar" ? TITLE.ar : TITLE.en,
    description: locale === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
  });
}

/**
 * Decision Labs: AI Agent Incident Lab. An original, fully simulated
 * tabletop exercise (no accounts, uploads, or AI calls). Follows the same
 * routing and SEO pattern as /challenge/agent-zero.
 */
export default async function AiAgentIncidentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return (
    <div data-brand="labs" className="mx-auto max-w-6xl px-4 py-8 tablet:px-6 tablet:py-12">
      <PageViewTracker event="challenge_viewed" props={{ locale: l }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [{ name: tNav("challenge"), path: "challenge/ai-agent-incident" }]),
          learningResourceSchema({
            locale: l,
            path: "challenge/ai-agent-incident",
            name: l === "ar" ? TITLE.ar : TITLE.en,
            description: l === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
            isFree: true,
          }),
        ]}
      />
      <AiAgentIncidentLab locale={l} />
    </div>
  );
}
