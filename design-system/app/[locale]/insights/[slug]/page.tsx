import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDgResources } from "@/lib/data-governance/resources";
import { getTranslations } from "next-intl/server";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { Link } from "@/lib/i18n/navigation";
import { JsonLd } from "@/components/site/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { clampMetaDescription } from "@/lib/seo/text";
import { addHeadingIds } from "@/lib/content/heading-anchors";
import { breadcrumbSchema, articleSchema } from "@/lib/seo/schema";
import { getArticleBySlug, getArticleLocaleSlugs } from "@/lib/content/articles";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { SourcesList } from "@/components/content/sources-list";
import { RelatedArticles } from "@/components/content/related-articles";
import { ComingSoonCta } from "@/components/content/coming-soon-cta";
import { ArticleMetaBadges } from "@/components/content/article-meta-badges";

// Always render fresh: DB/RLS were audited and confirmed clean, so
// a lingering 404 here was ISR (revalidate) caching an early/bad
// render of a slug. force-dynamic removes that caching layer
// entirely for this route so every request re-checks the DB.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isAppLocale(locale)) notFound();
  // Independent lookups run in parallel: each is a separate Supabase round
  // trip, and awaiting them one after another was most of this route's
  // time to first byte.
  const [article, dgResources] = await Promise.all([
    getArticleBySlug(locale, slug),
    getDgResources(locale),
  ]);
  if (!article) return {};

  // Old /insights address of a Data Governance guide: point search engines
  // at the canonical /data-governance page and keep this one out of the index.
  const dgMeta = dgResources.find((r) => r.slug === slug);
  if (dgMeta) {
    return buildMetadata({
      locale,
      path: `data-governance/${dgMeta.category}/${encodeURIComponent(dgMeta.slug)}`,
      title: article.metaTitle ?? article.title,
      description: clampMetaDescription(article.metaDescription ?? article.excerpt),
      noIndex: true,
    });
  }

  // Cyber Intelligence items live at /intelligence/[slug]; the /insights address
  // is a duplicate, so canonicalize to /intelligence and keep it out of the index.
  // An article is intelligence content when it carries intel_severity (the
  // same rule getLatestIntelligenceArticles uses), and getArticleBySlug
  // already loaded that column, so no second 500-row query is needed.
  if (article.intelSeverity) {
    return buildMetadata({
      locale,
      path: `intelligence/${article.slug}`,
      title: article.metaTitle ?? article.title,
      description: clampMetaDescription(article.metaDescription ?? article.excerpt),
      noIndex: true,
    });
  }

  // Bilingual articles are independently translated, not
  // transliterated, so the English and Arabic slugs for the "same"
  // article can legitimately differ (see 013_content_seed_flagship_articles.sql).
  // Without this override, hreflang/canonical for the *other* locale
  // would silently point at a slug that doesn't exist in that locale.
  const localeSlugs = await getArticleLocaleSlugs(article.id);

  return buildMetadata({
    locale,
    path: `insights/${slug}`,
    title: article.metaTitle ?? article.title,
    description: clampMetaDescription(article.metaDescription ?? article.excerpt),
    ogImagePath: article.ogImageUrl ?? undefined,
    alternatePaths: Object.fromEntries(
      Object.entries(localeSlugs).map(([l, s]) => [l, `insights/${s}`])
    ),
    article: {
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authorName: article.authorName,
    },
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  const [article, dgResources, t, tNav] = await Promise.all([
    getArticleBySlug(l, slug),
    getDgResources(l),
    getTranslations({ locale, namespace: "insights" }),
    getTranslations({ locale, namespace: "nav" }),
  ]);
  if (!article) notFound();

  // Data Governance guides live under /data-governance; send any old
  // /insights URL there so each guide has a single canonical address.
  const dgMatch = dgResources.find((r) => r.slug === slug);
  if (dgMatch) {
    redirect(`/${l}/data-governance/${dgMatch.category}/${encodeURIComponent(dgMatch.slug)}`);
  }

  // Intelligence items (intel_severity set) are canonical at /intelligence.
  if (article.intelSeverity) {
    redirect(`/${l}/intelligence/${encodeURIComponent(article.slug)}`);
  }


  const difficultyLabels = {
    beginner: t("difficulty.beginner"),
    intermediate: t("difficulty.intermediate"),
    advanced: t("difficulty.advanced"),
  } as const;
  const audienceLabels = {
    students: t("audience.students"),
    professionals: t("audience.professionals"),
    executives: t("audience.executives"),
    ciso: t("audience.ciso"),
    general: t("audience.general"),
  };

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 tablet:px-6">
      <JsonLd
        data={[
          breadcrumbSchema(l, [
            { name: tNav("insights"), path: "insights" },
            { name: article.title, path: `insights/${slug}` },
          ]),
          articleSchema({
            locale: l,
            slug,
            title: article.title,
            description: article.excerpt,
            datePublished: article.publishedAt,
            dateModified: article.updatedAt,
            authorName: article.authorName,
            imageUrl: article.ogImageUrl,
          }),
        ]}
      />
      <SiteBreadcrumb
        items={[
          { label: tNav("home"), href: "/" },
          { label: tNav("insights"), href: "/insights" },
          { label: article.title },
        ]}
      />

      <h1 className="mt-6 font-display text-3xl font-bold text-text-primary">{article.title}</h1>
      <p className="mt-2 text-sm text-text-muted">
        {article.authorName && `${article.authorName} · `}
        {article.publishedAt &&
          `${t("publishedOn")} ${new Date(article.publishedAt).toLocaleDateString(locale)}`}
        {article.updatedAt &&
          article.updatedAt !== article.publishedAt &&
          ` · ${t("updatedOn")} ${new Date(article.updatedAt).toLocaleDateString(locale)}`}
      </p>
      <ArticleMetaBadges
        difficulty={article.difficulty}
        audience={article.audience}
        difficultyLabels={difficultyLabels}
        audienceLabels={audienceLabels}
      />

      <div className="prose prose-neutral mt-8 max-w-none dark:prose-invert [&_h2]:scroll-mt-24 [&_h3]:scroll-mt-24">
        {/* `article.body` is authored content stored as HTML in the
            database by the (future) admin CMS, not user input, so
            rendering it directly here is safe from the same-origin
            content this route already trusts. It uses the shared
            .content-callout / .content-checklist / .content-comparison-table
            classes (styles/globals.css) for any visual pattern beyond
            plain prose. */}
        <div dangerouslySetInnerHTML={{ __html: addHeadingIds(article.body) }} />
      </div>

      <SourcesList
        sources={article.sources}
        locale={l}
        title={t("sourcesTitle")}
        accessedLabel={t("accessedLabel")}
      />

      <ComingSoonCta
        relatedLabKey={article.relatedLabKey}
        title={t("tryItTitle")}
        liveDescription={t("tryItLiveDescription")}
        liveLinkLabel={t("tryItLiveLink")}
        comingSoonDescription={t("tryItComingSoonDescription")}
        comingSoonLabel={t("tryItComingSoon")}
      />

      <RelatedArticles articles={article.relatedArticles} title={t("relatedTitle")} />

      <Link href="/insights" className="mt-10 inline-block text-sm text-primary hover:underline">
        {t("backLink")}
      </Link>
    </article>
  );
}
