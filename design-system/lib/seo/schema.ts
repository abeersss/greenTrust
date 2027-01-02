import { siteUrl, siteName, sameAsLinks, siteLogoPath, founderName } from "./site";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * JSON-LD builders. Every field here is either a structural fact
 * (URLs derived from routes, dates) or drawn directly from verified
 * project information (Dr. Abeer's real credentials and
 * memberships). None of these builders accept or fabricate customer
 * counts, review ratings, or testimonial content; AggregateRating and
 * Review types are deliberately not implemented here for that reason.
 */

/** Stable @id so Article.publisher and WebSite.publisher can reference the one Organization node. */
export const organizationId = `${siteUrl}/#organization`;

/**
 * The publisher logo is the site's existing shield mark (app/icon.svg),
 * rendered as a 512x512 PNG because Google's Organization and Article
 * guidance asks for a crawlable raster logo of at least 112x112.
 */
function logoObject() {
  return {
    "@type": "ImageObject",
    url: `${siteUrl}${siteLogoPath}`,
    width: 512,
    height: 512,
  };
}

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId,
    name: siteName,
    url: siteUrl,
    logo: logoObject(),
    sameAs: sameAsLinks,
    founder: {
      "@type": "Person",
      name: founderName,
    },
  };
}

export function personSchema(locale: AppLocale) {
  const url = `${siteUrl}/${locale}/about`;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Dr. Abeer Alshammari",
    url,
    honorificPrefix: "Dr.",
    jobTitle: "Cybersecurity Governance, Risk, and Compliance Practitioner",
    knowsAbout: [
      "Cybersecurity governance",
      "Governance, risk, and compliance (GRC)",
      "AI governance",
      "AI security",
      "AI risk management",
      "Digital trust",
      "Information security governance",
      "Data governance",
      "Zero trust architecture",
      "Cloud security governance",
      "Identity and access management",
      "Post-quantum cryptography",
      "Cyber resilience",
      "Regulatory compliance",
      "ISO/IEC 27001",
      "ISO/IEC 42001",
      "NIST Cybersecurity Framework",
      "Third-party risk management",
      "Cybersecurity strategy",
      "Responsible AI"
    ],
    hasCredential: [
      "Doctorate in Cybersecurity and Information Assurance",
      "CISM, Certified Information Security Manager",
      "CISSP, Certified Information Systems Security Professional",
      "ISO/IEC 27001:2022 Lead Auditor",
      "GRCP and GRCA, Governance, Risk and Compliance Professional and Auditor",
    ].map((name) => ({ "@type": "EducationalOccupationalCredential", name })),
    memberOf: [
      { "@type": "Organization", name: "ISACA", url: "https://www.isaca.org" },
      { "@type": "Organization", name: "ISC2", url: "https://www.isc2.org" },
      { "@type": "Organization", name: "IEEE", url: "https://www.ieee.org" },
      { "@type": "Organization", name: "Women in Cybersecurity (WiCyS)", url: "https://www.wicys.org" },
      {
        "@type": "Organization",
        name: "International Leadership Association (ILA)",
        url: "https://www.ila-net.org",
      },
      { "@type": "Organization", name: "Australian Computer Society (ACS)", url: "https://www.acs.org.au" },
      { "@type": "Organization", name: "Gartner", url: "https://www.gartner.com" },
      { "@type": "Organization", name: "Info-Tech Research Group", url: "https://www.infotech.com" },
    ],
  };
}

export function websiteSchema(locale: AppLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: `${siteUrl}/${locale}`,
    inLanguage: locale,
    publisher: { "@id": organizationId },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string; // path after locale, no leading slash, "" for home
}

export function breadcrumbSchema(locale: AppLocale, items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteUrl}/${locale}${item.path ? `/${item.path}` : ""}`,
    })),
  };
}

export interface ArticleSchemaInput {
  locale: AppLocale;
  slug: string;
  title: string;
  description: string | null;
  datePublished: string | null;
  /** articles.updated_at -- omitted when equal to/unset relative to datePublished so we never claim a revision that didn't happen. */
  dateModified?: string | null;
  authorName: string | null;
  imageUrl: string | null;
  /** "insights" (default) or "intelligence" -- must match the actual route the article lives at, since this URL is what search engines index. */
  basePath?: "insights" | "intelligence";
  /** Cyber Intelligence items use NewsArticle (Section 27); regular evergreen content stays Article. */
  schemaType?: "Article" | "NewsArticle";
}

export interface LearningResourceSchemaInput {
  locale: AppLocale;
  path: string;
  name: string;
  description: string;
  isFree: boolean;
}

/**
 * Used for the First Defender challenge (Milestone 2). LearningResource
 * is a real schema.org type (not invented for this project) with
 * `teaches`/`isAccessibleForFree` properties that fit an interactive,
 * free, educational scenario better than Quiz, which schema.org does
 * not formally define as a top-level type.
 */
export function learningResourceSchema(input: LearningResourceSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: input.name,
    description: input.description,
    url: `${siteUrl}/${input.locale}/${input.path}`,
    inLanguage: input.locale,
    isAccessibleForFree: input.isFree,
    learningResourceType: "Interactive scenario",
    provider: { "@type": "Organization", name: siteName },
  };
}

export function articleSchema(input: ArticleSchemaInput) {
  const basePath = input.basePath ?? "insights";
  const url = `${siteUrl}/${input.locale}/${basePath}/${input.slug}`;
  // Google's Article rich result needs an image. Articles without their
  // own og_image_url fall back to the same site-wide OG image the page's
  // og:image tag already uses (lib/seo/metadata.ts), so the two agree.
  const image = input.imageUrl
    ? input.imageUrl.startsWith("http")
      ? input.imageUrl
      : `${siteUrl}${input.imageUrl.startsWith("/") ? "" : "/"}${input.imageUrl}`
    : `${siteUrl}/opengraph-image`;
  // Link the founder byline to her About page (a real, existing route);
  // any other author name is emitted as a plain Person, as before.
  const author = input.authorName
    ? input.authorName === founderName
      ? { "@type": "Person", name: input.authorName, url: `${siteUrl}/${input.locale}/about` }
      : { "@type": "Person", name: input.authorName }
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": input.schemaType ?? "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: input.title,
    description: input.description ?? undefined,
    datePublished: input.datePublished ?? undefined,
    dateModified:
      input.dateModified && input.dateModified !== input.datePublished ? input.dateModified : undefined,
    inLanguage: input.locale,
    url,
    image,
    author,
    publisher: { "@type": "Organization", "@id": organizationId, name: siteName, logo: logoObject() },
  };
}

export interface WebApplicationSchemaInput {
  locale: AppLocale;
  path: string;
  name: string;
  description: string;
  /** schema.org applicationCategory, e.g. "SecurityApplication". */
  category: string;
}

/**
 * Free, browser-based tools (SiteScore). WebApplication is the
 * schema.org type for software used in a browser; the Offer at price 0
 * states only what the page itself says (the tool is free) and no
 * rating, review or usage count is emitted, consistent with the rule
 * at the top of this file.
 */
export function webApplicationSchema(input: WebApplicationSchemaInput) {
  const url = `${siteUrl}/${input.locale}/${input.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url,
    inLanguage: input.locale,
    applicationCategory: input.category,
    operatingSystem: "Any (web browser)",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    provider: { "@id": organizationId },
  };
}

export interface BookListItem {
  title: string;
  description: string;
  amazonUrl: string;
}

/**
 * The public /books page: an ItemList of Book nodes, one per active
 * row of the books table. Each Book's url is its real Amazon listing
 * (the page's own buy link) and its author is the founder, whose
 * About page is a real route. No ISBN, rating or price is emitted
 * because the books table does not store them.
 */
export function bookListSchema(locale: AppLocale, books: BookListItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    url: `${siteUrl}/${locale}/books`,
    itemListElement: books.map((book, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Book",
        name: book.title,
        description: book.description,
        url: book.amazonUrl,
        inLanguage: locale,
        author: { "@type": "Person", name: founderName, url: `${siteUrl}/${locale}/about` },
      },
    })),
  };
}
