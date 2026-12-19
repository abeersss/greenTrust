import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 16 Dec 2026: members-only downloads are read from disk by
  // app/api/download, so ship that folder with the function.
  experimental: {
    outputFileTracingIncludes: { "/api/download": ["./private-downloads/**"] },
  },
  // Security baseline (Phase 2, hardened Phase 7): a conservative
  // header set applied to every response. CSP is intentionally
  // permissive on `img-src`/`connect-src` for Supabase Storage/API and
  // Plausible analytics, but locks down `frame-ancestors`, disables
  // `object-src`, and disallows inline script execution beyond
  // Next.js's own hashed/nonce'd runtime chunks and the small amount
  // of inline JSON-LD this app renders (`script-src` allows
  // 'unsafe-inline' only for that reason; Next.js does not yet support
  // a nonce-based CSP for the App Router JSON-LD pattern used here).
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://plausible.io",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co https://plausible.io",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      // 2026-12-04: campaign landing page, shared only by link (email,
      // social). Kept out of search results and the sitemap.
      { source: "/showcase/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/showcase", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async rewrites() {
    return [{ source: "/showcase", destination: "/showcase/index.html" }];
  },
  // 2026-08-21: Stale-slug redirects. When an article's slug is
  // renamed after publication (e.g. Arabic route-repair pass), old
  // shared/bookmarked/indexed links to the previous slug 404 unless we
  // explicitly redirect them. Add one entry per renamed slug here
  // rather than silently 404ing traffic that arrives on a link that
  // used to work.
  async redirects() {
    return [
      {
        source: "/ar/intelligence/استغلال-فعلي-ثغرة-sharepoint-cve-2026-45659",
        destination: "/ar/intelligence/ثغرة-sharepoint-cve-2026-45659-استغلال-فعلي",
        permanent: true,
      },
      // 2026-11-04: Gallery page removed; send old links to Media & Press.
      { source: "/:locale(en|ar)/gallery", destination: "/:locale/media", permanent: true },
      { source: "/gallery", destination: "/media", permanent: true },
      // 2026-12-17: Phishing Hunter's live route is /challenge/first-defender.
      // A redirect inside the page component is streamed after
      // app/[locale]/loading.tsx, so it reaches crawlers as HTTP 200 plus a
      // meta refresh (a "soft" redirect). Redirecting here sends a real 308.
      {
        source: "/:locale(en|ar)/challenge/phishing-hunter",
        destination: "/:locale/challenge/first-defender",
        permanent: true,
      },
      // 2026-12-05: TrustCheck AI (/trustlab) and the USA microsite built on it
      // (/usa) are taken offline until Dr. Abeer's final decision. The files stay
      // in public/ so they can be restored by deleting these four entries.
      // Temporary (307) on purpose, so browsers and search engines do not cache it.
      { source: "/trustlab", destination: "/", permanent: false },
      { source: "/trustlab/:path*", destination: "/", permanent: false },
      { source: "/usa", destination: "/", permanent: false },
      { source: "/usa/:path*", destination: "/", permanent: false },
    ];
  },
  // No explicit "/" redirect here: middleware.ts already redirects the
  // bare root to the visitor's best-matching locale (falling back to
  // the default), based on their Accept-Language header, which a
  // hardcoded redirect to /en would override for Arabic-speaking
  // visitors.
};

export default withNextIntl(nextConfig);
