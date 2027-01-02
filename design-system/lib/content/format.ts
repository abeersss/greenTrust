import type { AppLocale } from "@/lib/i18n/config";

/**
 * Locale-correct "published" date for article cards, matching the
 * `Intl.DateTimeFormat` convention already used for `memberSince` on
 * the account page. Returns null (rather than an empty string) when
 * there's no date to show, so callers can conditionally render.
 */
export function formatArticleDate(locale: AppLocale, iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
}

/**
 * Canonical internal path for an article card or link. Cyber Intelligence
 * items (any article carrying `intelSeverity`) are canonical at
 * /intelligence/[slug]; their /insights/[slug] address only exists to
 * redirect there. Linking straight to the canonical URL saves crawlers and
 * visitors a redirect hop and stops internal links pointing at a noindex
 * duplicate.
 */
export function articleHref(article: { slug: string; intelSeverity?: string | null }): string {
  return article.intelSeverity ? `/intelligence/${article.slug}` : `/insights/${article.slug}`;
}
