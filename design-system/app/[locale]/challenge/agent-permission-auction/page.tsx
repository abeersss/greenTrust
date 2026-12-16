import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AgentPermissionAuction } from "@/components/challenge/agent-permission-auction";
import { JsonLd } from "@/components/site/json-ld";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, learningResourceSchema } from "@/lib/seo/schema";
import { siteUrl } from "@/lib/seo/site";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LabLoginGate } from "@/components/labs/lab-login-gate";
import { LabStorageScope } from "@/components/labs/lab-storage-scope";
import { LabCover } from "@/components/labs/lab-cover";
import { DECISION_LAB_COVERS } from "@/lib/labs/covers";

const TITLE = {
  en: "Agent Permission Auction | CyberAbeer Decision Labs",
  ar: "مزاد صلاحيات الوكيل | معامل قرار CyberAbeer",
};
const DESCRIPTION = {
  en: "An AI agent for your invoices bids for eight permissions. You have a risk budget of 8 points. Grant what it needs, deploy it, and watch a poisoned invoice test every permission you gave away.",
  ar: "وكيل ذكاء اصطناعي لفواتيرك يزايد على ثماني صلاحيات، ولديك ميزانية مخاطر من 8 نقاط. امنحه ما يحتاجه، وشغّله، وشاهد فاتورة مسمومة تختبر كل صلاحية منحتها.",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "challenge/agent-permission-auction",
    title: locale === "ar" ? TITLE.ar : TITLE.en,
    description: locale === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
  });
}

/**
 * Agent Permission Auction (Decision Lab, prototype 15 Dec 2026, John).
 * Same page pattern as the AI Data Exposure Challenge: cover banner,
 * login gate for signed-out visitors (Dr. Abeer's 14 Dec decision: every
 * lab needs an account). Finished runs are saved and claimed for XP and
 * the Agent Permission Broker badge (16 Dec 2026, needs migration 016).
 */
export default async function AgentPermissionAuctionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const shareUrl = `${siteUrl}/${l}/challenge/agent-permission-auction`;
  const supabase = await createSupabaseServerClient();
  const user = (await supabase.auth.getUser()).data.user;

  return (
    <div data-brand="labs" className="mx-auto max-w-6xl px-4 py-8 tablet:px-6 tablet:py-12">
      <PageViewTracker event="challenge_viewed" props={{ locale: l, challenge: "agent-permission-auction" }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [{ name: tNav("challenge"), path: "challenge/agent-permission-auction" }]),
          learningResourceSchema({
            locale: l,
            path: "challenge/agent-permission-auction",
            name: l === "ar" ? TITLE.ar : TITLE.en,
            description: l === "ar" ? DESCRIPTION.ar : DESCRIPTION.en,
            isFree: true,
          }),
        ]}
      />
      <LabCover locale={l} {...DECISION_LAB_COVERS["agent-permission-auction"]!} />
      <LabStorageScope userId={user?.id ?? null} />
      {user ? (
        <AgentPermissionAuction locale={l} shareUrl={shareUrl} />
      ) : (
        <LabLoginGate locale={l} next={`/${l}/challenge/agent-permission-auction`} />
      )}
    </div>
  );
}
