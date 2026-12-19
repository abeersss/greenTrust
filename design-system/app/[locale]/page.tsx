import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/site/json-ld";
import { SiteIdentityAudio } from "@/components/site/site-identity-audio";
import { HomepageTicker } from "@/components/site/homepage-ticker";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { Building2, GraduationCap, ArrowRight, Gauge, FlaskConical, BookOpen } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/motion";
import { HeroOrbit } from "@/components/home/hero-orbit";
import { GovernanceGraphic, SiteScoreDial, ClassificationGraphic, LabsPathGraphic } from "@/components/home/explainer-graphics";
import { ArticleCard } from "@/components/content/article-card";
import { IntelligenceCard } from "@/components/content/intelligence-card";
import { getPublishedArticles, getLatestIntelligenceArticles, type IntelSeverity, type IntelStoryStatus } from "@/lib/content/articles";
import { getHomepageBanner } from "@/lib/content/banner";
import { formatArticleDate } from "@/lib/content/format";

// ISR: same reasoning as /insights and /intelligence -- this page
// makes no dynamic API calls, so without this it would be cached
// fully static at build time and the "Latest CyberAbeer Insights" /
// "Latest Cyber Intelligence" sections would never pick up newly
// auto-published articles without a full redeploy.
export const revalidate = 1800;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildMetadata({ locale, path: "", title: t("homeTitle"), description: t("homeDescription") });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  const t = await getTranslations({ locale, namespace: "home" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tInsights = await getTranslations({ locale, namespace: "insights" });
  const tIntel = await getTranslations({ locale, namespace: "intelligence" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  // "Learn. Practice. Grow. Free with CyberAbeer." set as a typographic statement.
  const promiseWords = t("brandPromise")
    .split(".")
    .map((w) => w.trim())
    .filter(Boolean);

  const latestArticles = (await getPublishedArticles(l)).slice(0, 3);
  // Section 21 of the Cyber Intelligence directive: a restrained
  // homepage section, capped at 3-5 items, that must not let news
  // dominate CyberAbeer's learning identity -- so this stays a single
  // row (4 items) below the fold, not a second hero.
  const latestIntel = await getLatestIntelligenceArticles(l, 4);
  const banner = await getHomepageBanner(l);
  const intelSeverityLabels = {
    critical: tIntel("severity.critical"),
    high: tIntel("severity.high"),
    important: tIntel("severity.important"),
    informational: tIntel("severity.informational"),
  } as Record<IntelSeverity, string>;
  const intelStoryStatusLabels = {
    developing: tIntel("storyStatus.developing"),
    confirmed: tIntel("storyStatus.confirmed"),
    updated: tIntel("storyStatus.updated"),
    resolved: tIntel("storyStatus.resolved"),
  } as Record<IntelStoryStatus, string>;

  return (
    <div className="flex flex-col">
      {/* Scrolling homepage banner: founder-editable greeting
          (/founder/banner) plus the visitor's current date, always
          shown in their own language. Renders first so it's the
          very top of the page. */}
      {banner.enabled && <HomepageTicker locale={l} greeting={banner.greeting} />}

      {/* Site identity theme song (2026-08-03): muted-autoplay with a
          click-to-unmute control, homepage-only per the founder's
          explicit placement choice. */}
      <SiteIdentityAudio locale={l} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: t("heroTitle"),
        }}
      />

      {/* Home redesign (15 Dec 2026, Dr. Abeer): cinematic, calm, Apple-like
          rhythm with CyberAbeer's own navy, teal and gold. Every word below
          is the existing copy; only the layout and the graphics are new. */}

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#06141b] text-white">
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-40 start-1/2 -z-10 h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-[#0f4c5c] opacity-50 blur-[120px] rtl:translate-x-1/2"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-16 tablet:px-6 tablet:pb-24 tablet:pt-24 desktop:grid-cols-[1.05fr_1fr]">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d4a52c]/40 bg-[#d4a52c]/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#f2d27a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d4a52c]" aria-hidden="true" />
              {t("heroKicker")}
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight tablet:text-6xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">{t("heroSubtitle")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="rounded-full bg-[#d4a52c] text-[#06141b] hover:bg-[#e6bb4a]">
                <a href="/showcase" className="plausible-event-name=Home+Story">
                  {t("storyCta")}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent text-white hover:bg-white/10">
                <a href="#paths">{t("journeysHeading")}</a>
              </Button>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <HeroOrbit labels={["GreenTrust AI", "CyberAbeer Labs", tNav("research")]} />
          </Reveal>
        </div>
      </section>

      {/* Brand promise, set big */}
      <section className="bg-[#06141b] pb-20 text-white tablet:pb-28">
        <Reveal className="mx-auto max-w-5xl px-4 text-center tablet:px-6">
          <p className="font-display text-4xl font-bold tracking-tight tablet:text-7xl">
            {promiseWords.slice(0, 3).map((word, i) => (
              <span
                key={word}
                className={
                  i === 2
                    ? "bg-gradient-to-r from-[#f4d77f] to-[#d4a52c] bg-clip-text text-transparent"
                    : "text-white"
                }
              >
                {word}.{" "}
              </span>
            ))}
          </p>
          {promiseWords[3] && <p className="mt-4 text-lg text-white/60">{promiseWords[3]}.</p>}
        </Reveal>
      </section>

      {/* Two paths */}
      <section id="paths" className="scroll-mt-20 bg-bg py-20 tablet:py-28">
        <div className="mx-auto max-w-6xl px-4 tablet:px-6">
          <Reveal>
            <h2 className="text-center font-display text-3xl font-bold tracking-tight text-text-primary tablet:text-5xl">
              {t("journeysHeading")}
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 desktop:grid-cols-2">
            <Reveal className="h-full">
              <div data-brand="greentrust" className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-[#0b2530] text-white shadow-xl">
                <div className="p-8 tablet:p-10">
                  <Building2 className="h-7 w-7 text-[#5fb3c2]" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-2xl font-bold tablet:text-3xl">{t("orgTitle")}</h3>
                  <p className="mt-3 max-w-md text-white/70">{t("orgBody")}</p>
                  <Link
                    href="/greentrust"
                    className="mt-6 inline-flex items-center gap-2 font-semibold text-[#f2d27a] hover:underline"
                  >
                    {t("orgCta")}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-auto h-56 px-6 pb-6 tablet:h-64">
                  <GovernanceGraphic />
                </div>
              </div>
            </Reveal>
            <Reveal className="h-full" delay={0.1}>
              <div data-brand="labs" className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-surface-tint shadow-xl">
                <div className="p-8 tablet:p-10">
                  <GraduationCap className="h-7 w-7 text-accent" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-2xl font-bold text-text-primary tablet:text-3xl">{t("learnerTitle")}</h3>
                  <p className="mt-3 max-w-md text-text-secondary">{t("learnerBody")}</p>
                  <Link href="/labs" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                    {t("learnerCta")}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                  </Link>
                </div>
                <div className="relative mt-auto h-56 overflow-hidden tablet:h-64">
                  <Image
                    src="/images/home/learner-analyst.webp"
                    alt={l === "ar" ? "محلل أمن ببدلة رسمية أمام خريطة قرار تفاعلية لاكتشاف التهديدات والاستجابة لها" : "A security analyst in a suit at an interactive decision map for detecting and responding to threats"}
                    fill
                    sizes="(min-width: 1024px) 560px, 100vw"
                    className="home-drift object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-[#5fb3c2]/15 to-transparent home-scan" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute inset-x-6 bottom-3 h-16">
                    <LabsPathGraphic />
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* New: SiteScore + Classification Companion */}
      <section className="bg-bg pb-20 tablet:pb-28">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 tablet:px-6 desktop:grid-cols-2">
          <Reveal className="h-full">
            <section
              aria-labelledby="sitescore-announce"
              className="flex h-full flex-col overflow-hidden rounded-[28px] bg-gradient-to-b from-[#0f4c5c] to-[#0b2530] text-white shadow-xl"
            >
              <div className="p-8 tablet:p-10">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#f2d27a]">{t("siteScoreKicker")}</p>
                <h2 id="sitescore-announce" className="mt-2 font-display text-2xl font-bold tablet:text-3xl">
                  {t("siteScoreTitle")}
                </h2>
                <p className="mt-3 text-white/70">{t("siteScoreBody")}</p>
                <Button asChild className="mt-6 rounded-full bg-white text-[#0b2530] hover:bg-white/90">
                  <Link href="/free-tools/site-score" className="plausible-event-name=Home+SiteScore">
                    {t("siteScoreCta")}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <div className="mx-auto mt-auto h-48 w-full max-w-sm px-6 pb-6">
                <SiteScoreDial />
              </div>
            </section>
          </Reveal>
          <Reveal className="h-full" delay={0.1}>
            <section
              data-brand="greentrust"
              aria-labelledby="companion-announce"
              className="flex h-full flex-col overflow-hidden rounded-[28px] border border-border bg-surface shadow-xl"
            >
              <div className="p-8 tablet:p-10">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {l === "ar" ? "جديد · حوكمة البيانات" : "New · Data Governance"}
                </p>
                <h2 id="companion-announce" className="mt-2 font-display text-2xl font-bold text-text-primary tablet:text-3xl">
                  {l === "ar" ? "رفيق تصنيف البيانات من GreenTrust" : "Introducing the GreenTrust Classification Companion"}
                </h2>
                <p className="mt-3 text-text-secondary">
                  {l === "ar"
                    ? "يحوّل سياسة التصنيف لديك إلى قواعد، ويقترح مستوى لكل ملف في Microsoft 365 مع البند الذي يدعمه، ويترك القرار لشخص مسؤول."
                    : "It turns your classification policy into rules, proposes a level for each Microsoft 365 file with the clause behind it, and leaves the decision to a person."}
                </p>
                <Button asChild className="mt-6 rounded-full">
                  <Link href="/data-governance/classification-companion" className="plausible-event-name=Home+Companion">
                    {l === "ar" ? "اطلب عرضًا توضيحيًا" : "Request a demo"}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <div className="mx-auto mt-auto h-48 w-full max-w-sm px-6 pb-6">
                <ClassificationGraphic />
              </div>
            </section>
          </Reveal>
        </div>
      </section>

      {/* Founder */}
      <section className="overflow-hidden bg-[#06141b] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 tablet:px-6 tablet:py-24 desktop:grid-cols-[0.9fr_1.1fr]">
          <Reveal direction="left">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-[28px] ring-1 ring-[#d4a52c]/40">
              <Image
                src="/images/labs/covers/grcl-innovation.webp"
                alt={l === "ar" ? "قاعة مجلس إدارة عند الغروب وعلى الشاشة خريطة مخاطر" : "A boardroom at dusk with a risk heat map on the screen"}
                fill
                sizes="(min-width: 1024px) 512px, 90vw"
                className="home-drift object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-[#d4a52c]/10 to-transparent home-scan" aria-hidden="true" />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#06141b]/80 to-transparent" />
            </div>
          </Reveal>
          <Reveal direction="right" delay={0.1}>
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight tablet:text-5xl">{t("founderHeading")}</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">{t("founderBody")}</p>
            <Button asChild variant="outline" className="mt-8 rounded-full border-[#d4a52c]/60 bg-transparent text-[#f2d27a] hover:bg-[#d4a52c]/10">
              <Link href="/about">{t("founderCta")}</Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Free tools / Research / Insights */}
      <section className="bg-bg py-20 tablet:py-24">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 tablet:grid-cols-3 tablet:px-6">
          {[
            { icon: Gauge, title: t("toolsHeading"), body: t("toolsBody"), href: "/free-tools" as const },
            { icon: FlaskConical, title: t("researchHeading"), body: t("researchBody"), href: "/research" as const },
            { icon: BookOpen, title: t("insightsHeading"), body: t("insightsBody"), href: "/insights" as const },
          ].map((item, i) => (
            <Reveal key={item.href} delay={0.08 * i} className="h-full">
              <Link
                href={item.href}
                className="group flex h-full flex-col rounded-[24px] border border-border bg-surface p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <span className="home-float flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0b2530] text-[#f2d27a]" style={{ animationDelay: `${i * 0.8}s` }}>
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-xl font-bold text-text-primary">{item.title}</h3>
                <p className="mt-2 text-text-secondary">{item.body}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-primary">
                  {tCommon("learnMore")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Latest CyberAbeer Insights */}
      {latestArticles.length > 0 && (
        <section className="border-t border-border bg-surface-raised">
          <div className="mx-auto max-w-6xl px-4 py-16 tablet:px-6">
            <div className="flex flex-col items-start justify-between gap-4 tablet:flex-row tablet:items-end">
              <div>
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  {t("latestInsightsHeading")}
                </h2>
                <p className="mt-2 max-w-2xl text-text-secondary">{t("latestInsightsIntro")}</p>
              </div>
              <Button asChild variant="outline" className="shrink-0">
                <Link href="/insights">
                  {t("exploreAllInsightsCta")}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-6 tablet:grid-cols-3">
              {latestArticles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  dateLabel={formatArticleDate(l, article.publishedAt)}
                  readingTimeLabel={
                    article.readingTimeMinutes
                      ? tInsights("readingTimeMinutes", { minutes: article.readingTimeMinutes })
                      : null
                  }
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Cyber Intelligence -- deliberately restrained (max 4
          items, one row, below Insights) so it doesn't overtake the
          homepage's learning identity, per the founder's directive. */}
      {latestIntel.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 tablet:px-6">
            <div className="flex flex-col items-start justify-between gap-4 tablet:flex-row tablet:items-end">
              <div>
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  {tIntel("homeSectionTitle")}
                </h2>
                <p className="mt-2 max-w-2xl text-text-secondary">{tIntel("homeSectionIntro")}</p>
              </div>
              <Button asChild variant="outline" className="shrink-0">
                <Link href="/intelligence">
                  {tIntel("homeSectionCta")}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-6 tablet:grid-cols-2 desktop:grid-cols-4">
              {latestIntel.map((article) => (
                <IntelligenceCard
                  key={article.id}
                  article={article}
                  publishedLabel={formatArticleDate(l, article.publishedAt)}
                  updatedLabel={null}
                  severityLabels={intelSeverityLabels}
                  storyStatusLabels={intelStoryStatusLabels}
                  menaRelevanceLabel={tIntel("menaRelevanceLabel")}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
