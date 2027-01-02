import type { MetadataRoute } from "next";
import { locales, type AppLocale } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site";
import { getPublishedArticles, getLatestIntelligenceArticles, getTopLevelPillars, getCategoryBySlug } from "@/lib/content/articles";
import { getPublishedToolResources } from "@/lib/tools/tool-resources";
import { getDgResources } from "@/lib/data-governance/resources";

// getPublishedArticles goes through the cookie-aware Supabase server
// client, which makes this route use a dynamic API (`cookies`) and
// therefore ineligible for build-time static generation. Rendering it
// per-request instead (rather than reworking the shared articles
// query to a cookie-free client) is the simplest fix for a low-traffic
// route like this.
export const dynamic = "force-dynamic";

/**
 * Every indexable static route, in both locales, each with a
 * `languages` alternates map so the sitemap itself reinforces the
 * hreflang relationship (not just the per-page <link> tags). Login
 * and register are deliberately excluded: they're marked noIndex in
 * their metadata and have no unique content to list.
 *
 * All 6 Decision Labs (PHASE 8 SEO pass, 2026-08-01): every
 * `/challenge/*` route that has shipped a real, playable lab must be
 * listed here -- this array previously only had `challenge/first-defender`
 * hardcoded, which meant network-guardian, soc-night-shift,
 * data-guardian, grcl-innovation, and agent-zero were all live and
 * linked from the Decision Labs landing page but completely invisible
 * to search engines via the sitemap. `labs/decision-labs` itself (the
 * landing page that lists all 6 cards) was missing too, for the same
 * reason -- only the parent `/labs` marketing page was listed.
 *
 * CyberAbeer CTF track (2026-08-02): a second, structurally different
 * challenge track alongside Decision Labs -- 6 flag-submission
 * challenges under `/labs/ctf/[slug]`, plus the `/labs/ctf` listing
 * page itself. Listed individually (not derived dynamically) since
 * the CTF challenge set is static data in lib/ctf/challenges.ts, same
 * treatment as the Decision Labs challenge routes above.
 *
 * Insights article URLs are appended dynamically per locale from
 * whatever is actually published; with zero articles published this
 * contributes nothing, which is correct rather than listing
 * placeholder URLs that 404.
 */
const staticPaths = [
  "",
  "about",
  "media",
  "greentrust",
  "for-organizations",
  "aegis",
  "data-governance/classification-companion",
  "labs",
  "labs/decision-labs",
  "labs/digital-asset-protection",
  "labs/digital-asset-protection/asset-hunt",
  "labs/digital-asset-protection/risk-board",
  "labs/digital-asset-protection/traffic-detective",
  "labs/digital-asset-protection/access-review",
  "labs/digital-asset-protection/recovery-commander",
  "labs/ctf",
  "cpe",
  "free-tools",
  "free-tools/ai-governance-quick-check",
  "free-tools/quantum-readiness-quick-check",
  "research",
  "insights",
  "terms",
  "privacy",
  "refund-policy",
  "learn",
  "intelligence",
  "data-governance",
  "data-governance/classification",
  "data-governance/governance",
  "data-governance/quality",
  "data-governance/mdm",
  "contact",
  "books",
  "labs/quick-checks",
  "for-organizations/cybersecurity-posture-assessment",
  "challenge/first-defender",
  "challenge/network-guardian",
  "challenge/soc-night-shift",
  "challenge/data-guardian",
  "challenge/grcl-innovation",
  "challenge/agent-zero",
  "challenge/ai-data-exposure",
  "free-tools/site-score",
  "for-organizations/devsecops",
  "for-organizations/tabletop-exercise",
  "labs/ctf/web-hidden-in-plain-sight",
  "labs/ctf/web-broken-access-control",
  "labs/ctf/forensics-suspicious-log",
  "labs/ctf/forensics-deleted-file",
  "labs/ctf/crypto-caesars-mistake",
  "labs/ctf/crypto-weak-key",
];

/**
 * Everything the sitemap needs for one locale, fetched once.
 *
 * The sitemap used to await ~100 Supabase round trips one after another
 * (pillars, then every pillar's hubs, twice; the published-article and
 * intelligence lists twice per locale; Data Governance resources twice),
 * and the live /sitemap.xml took 23-35 s to start responding. Crawlers
 * time out on responses that slow, so new articles were slow to be found.
 * React `cache` cannot be relied on to dedupe inside this metadata route, so
 * each list is now loaded exactly once per locale, independent lookups run
 * in parallel, and both locales load at the same time. The URLs, order,
 * priorities and alternates emitted are unchanged.
 */
async function loadLocaleData(locale: AppLocale) {
  const [pillars, intelligenceArticles, publishedArticles, dgResources, toolResources] = await Promise.all([
    getTopLevelPillars(locale),
    getLatestIntelligenceArticles(locale, 500),
    getPublishedArticles(locale),
    getDgResources(locale),
    getPublishedToolResources(locale),
  ]);
  const pillarCategories = await Promise.all(pillars.map((pillar) => getCategoryBySlug(locale, pillar.slug)));
  const hubsByPillar = pillarCategories.map((category) => category?.hubs ?? []);
  return { locale, pillars, hubsByPillar, intelligenceArticles, publishedArticles, dgResources, toolResources };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const localeData = await Promise.all(locales.map((locale) => loadLocaleData(locale)));

  // Topic (pillar and hub) URLs for every locale, keyed by category id,
  // so each topic entry below can list its language alternates.
  const topicUrl = (locale: string, slug: string) => `${siteUrl}/${locale}/topics/${encodeURIComponent(slug)}`;
  const topicUrlsById = new Map<string, Record<string, string>>();
  for (const { locale, pillars, hubsByPillar } of localeData) {
    pillars.forEach((pillar, i) => {
      const p = topicUrlsById.get(pillar.id) ?? {};
      p[locale] = topicUrl(locale, pillar.slug);
      topicUrlsById.set(pillar.id, p);
      for (const hub of hubsByPillar[i] ?? []) {
        const h = topicUrlsById.get(hub.id) ?? {};
        h[locale] = topicUrl(locale, hub.slug);
        topicUrlsById.set(hub.id, h);
      }
    });
  }
  const topicAlternates = (id: string) => {
    const urls = topicUrlsById.get(id);
    return urls && Object.keys(urls).length > 1
      ? { languages: { ...urls, ...(urls.en ? { "x-default": urls.en } : {}) } }
      : undefined;
  };

  for (const path of staticPaths) {
    const urlByLocale = new Map<string, string>();
    for (const locale of locales) {
      urlByLocale.set(locale, `${siteUrl}/${locale}${path ? `/${path}` : ""}`);
    }
    // `noUncheckedIndexedAccess` means a plain object's index signature
    // reads back as `string | undefined`; a Map plus Object.fromEntries
    // avoids that without needing a non-null assertion, since every
    // locale was just set above.
    const languages = Object.fromEntries(urlByLocale);

    // Every playable Decision Lab is a conversion-driving page, so all
    // of them get the same 0.8 priority `challenge/first-defender` used
    // to have alone -- there's no reason the first lab built should
    // outrank the other five in the sitemap's own priority signal.
    // CTF challenge pages get the same 0.8 treatment as Decision Labs
    // challenge pages -- both are conversion-driving, playable content;
    // the `labs/ctf` listing page itself sits at 0.75, same tier as
    // `labs/decision-labs`.
    const isChallenge = path.startsWith("challenge/") || path.startsWith("labs/ctf/");
    const priority =
      path === ""
        ? 1
        : isChallenge
          ? 0.8
          : path === "labs/decision-labs" || path === "labs/ctf"
            ? 0.75
            : 0.7;

    for (const locale of locales) {
      entries.push({
        url: urlByLocale.get(locale) ?? `${siteUrl}/${locale}`,
        // No lastModified for static routes: stamping them with "now" on
        // every request told Google that ~80 pages changed every time it
        // fetched the sitemap, which teaches it to ignore our lastmod
        // values altogether (including the real ones on articles).
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority,
        alternates: { languages },
      });
    }
  }

  // Bilingual article URLs need hreflang alternates in the sitemap too
  // (static pages already have them). The EN and AR slugs for the same
  // article differ (e.g. "x" and "ar-x"), so the pairing has to be by
  // article id, collected across every locale before entries are built.
  const insightUrlsById = new Map<string, Record<string, string>>();
  const intelUrlsById = new Map<string, Record<string, string>>();
  for (const { locale, intelligenceArticles, publishedArticles } of localeData) {
    const intelIds = new Set(intelligenceArticles.map((a) => a.id));
    for (const a of intelligenceArticles) {
      const m = intelUrlsById.get(a.id) ?? {};
      m[locale] = `${siteUrl}/${locale}/intelligence/${a.slug}`;
      intelUrlsById.set(a.id, m);
    }
    for (const a of publishedArticles) {
      if (intelIds.has(a.id)) continue;
      const m = insightUrlsById.get(a.id) ?? {};
      m[locale] = `${siteUrl}/${locale}/insights/${a.slug}`;
      insightUrlsById.set(a.id, m);
    }
  }
  // Only emit alternates when the article really exists in 2+ locales,
  // plus x-default pointing at English, matching the per-page tags.
  const alternatesFor = (urls: Record<string, string> | undefined) =>
    urls && Object.keys(urls).length > 1
      ? { languages: { ...urls, ...(urls.en ? { "x-default": urls.en } : {}) } }
      : undefined;

  for (const { locale, pillars, hubsByPillar, intelligenceArticles, publishedArticles, dgResources, toolResources } of localeData) {
    const dgSlugs = new Set(dgResources.map((r) => r.slug));
    // Cyber Intelligence items live at /intelligence/[slug]; listing the same
    // article under /insights as well would publish duplicate URLs.
    const intelSlugs = new Set(intelligenceArticles.map((a) => a.slug));
    const articles = publishedArticles.filter((a) => !dgSlugs.has(a.slug) && !intelSlugs.has(a.slug));
    for (const r of dgResources) entries.push({ url: siteUrl + "/" + locale + "/data-governance/" + r.category + "/" + encodeURIComponent(r.slug), lastModified: r.date ? new Date(r.date) : undefined, changeFrequency: "monthly", priority: 0.7 });
    for (const article of articles) {
      entries.push({
        url: `${siteUrl}/${locale}/insights/${article.slug}`,
        lastModified: article.updatedAt
          ? new Date(article.updatedAt)
          : article.publishedAt
            ? new Date(article.publishedAt)
            : new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
        alternates: alternatesFor(insightUrlsById.get(article.id)),
      });
    }

    // Cyber Intelligence items get their own /intelligence/[slug] URLs
    // (not /insights) and a slightly higher changeFrequency since
    // developing stories can update -- "monthly" would undersell how
    // often a DEVELOPING/UPDATED item's lastmod actually moves.
    for (const article of intelligenceArticles) {
      entries.push({
        url: `${siteUrl}/${locale}/intelligence/${article.slug}`,
        lastModified: article.updatedAt
          ? new Date(article.updatedAt)
          : article.publishedAt
            ? new Date(article.publishedAt)
            : new Date(),
        changeFrequency: "weekly",
        priority: 0.65,
        alternates: alternatesFor(intelUrlsById.get(article.id)),
      });
    }

    // Pillar and hub topic pages (/topics/[pillar]) are indexable
    // taxonomy pages that organize the published articles above; they
    // exist independent of any single article's publish state, so they
    // list unconditionally per locale rather than being derived from
    // the article set.
    // Arabic topic slugs are percent-encoded like the Data Governance
    // URLs above, and each topic URL carries its en/ar/x-default pair
    // (matched by category id), the same alternates the page itself emits.
    pillars.forEach((pillar, i) => {
      entries.push({
        url: topicUrl(locale, pillar.slug),
        changeFrequency: "weekly",
        priority: 0.65,
        alternates: topicAlternates(pillar.id),
      });
      for (const hub of hubsByPillar[i] ?? []) {
        entries.push({
          url: topicUrl(locale, hub.slug),
          changeFrequency: "weekly",
          priority: 0.6,
          alternates: topicAlternates(hub.id),
        });
      }
    });

    // Founder-managed Free Tools downloads (migration 030): each
    // published tool_resources row gets its own shareable
    // /free-tools/downloads/[id] URL so the per-tool OpenGraph-image
    // page built for LinkedIn/X sharing is also independently
    // indexable, not just reachable via the /free-tools hub grid.
    for (const tool of toolResources) {
      entries.push({
        url: `${siteUrl}/${locale}/free-tools/downloads/${tool.id}`,
        changeFrequency: "monthly",
        priority: 0.55,
      });
    }
  }

  return entries;
}
