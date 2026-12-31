import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AiDataExposureChallenge } from "@/components/challenge/ai-data-exposure-challenge";
import { JsonLd } from "@/components/site/json-ld";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, learningResourceSchema } from "@/lib/seo/schema";
import { siteUrl } from "@/lib/seo/site";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { getCertificateAccountStatus } from "@/lib/actions/certificate";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LabLoginGate } from "@/components/labs/lab-login-gate";
import { LAB_GATE_PREVIEWS } from "@/lib/labs/gate-previews";
import { LabStorageScope } from "@/components/labs/lab-storage-scope";
import { LabCover } from "@/components/labs/lab-cover";
import { CpeAlignmentCard } from "@/components/cpe/cpe-alignment-card";
import { decisionAlignment } from "@/lib/cpe/alignment";
import { DECISION_LAB_COVERS } from "@/lib/labs/covers";

const TITLE = {
  en: "AI Data Exposure Challenge | CyberAbeer Decision Labs",
  ar: "تحدي تسرّب البيانات إلى الذكاء الاصطناعي | معامل قرار CyberAbeer",
};
const DESCRIPTION = {
  en: "An employee is about to paste sensitive notes into a public AI chatbot. You have one minute to decide what to redact. See what leaks, and take away a rule your team can use tomorrow. Free, no signup.",
  ar: "موظفة على وشك لصق ملاحظات حساسة في روبوت محادثة عام. أمامك دقيقة واحدة لتقرر ما تحجبه. اكتشف ما الذي تسرّب، واخرج بقاعدة يطبقها فريقك غدًا. مجاني ودون تسجيل.",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "challenge/ai-data-exposure",
    title: locale === "ar" ? TITLE.ar : TITLE.en,
    description: locale === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
  });
}

/**
 * AI Data Exposure Challenge (prototype, Dec 2026). Same routing/SEO
 * pattern as the other Decision Labs. Runs are saved for XP and the AI Prompt Guardian badge (2026-12-09, needs migration 014); a passing
 * result can be claimed as a CyberAbeer certificate (2026-12-05).
 */
export default async function AiDataExposurePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const shareUrl = `${siteUrl}/${l}/challenge/ai-data-exposure`;
  const account = await getCertificateAccountStatus();
  const supabase = await createSupabaseServerClient();
  const user = (await supabase.auth.getUser()).data.user;

  return (
    <div data-brand="labs" className="mx-auto max-w-6xl px-4 py-8 tablet:px-6 tablet:py-12">
      <PageViewTracker event="challenge_viewed" props={{ locale: l, challenge: "ai-data-exposure" }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [{ name: tNav("challenge"), path: "challenge/ai-data-exposure" }]),
          learningResourceSchema({
            locale: l,
            path: "challenge/ai-data-exposure",
            name: l === "ar" ? TITLE.ar : TITLE.en,
            description: l === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
            isFree: true,
          }),
        ]}
      />
      <LabCover locale={l} {...DECISION_LAB_COVERS["ai-data-exposure"]!} />
      <LabStorageScope userId={user?.id ?? null} />
      {account.signedIn ? (
        <AiDataExposureChallenge
          locale={l}
          shareUrl={shareUrl}
          signedIn={account.signedIn}
          accountFullName={account.accountFullName}
        />
      ) : (
        <LabLoginGate locale={l} next={`/${l}/challenge/ai-data-exposure`} preview={LAB_GATE_PREVIEWS["ai-data-exposure"]} />
      )}
      <CpeAlignmentCard locale={l} alignment={decisionAlignment("ai-data-exposure")!} className="mt-10" />
    </div>
  );
}
