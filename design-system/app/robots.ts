import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/en/login",
          "/ar/login",
          "/en/register",
          "/ar/register",
          "/en/forgot-password",
          "/ar/forgot-password",
          "/en/reset-password",
          "/ar/reset-password",
          "/en/account",
          "/ar/account",
          "/en/founder",
          "/ar/founder",
          "/api/",
          // TrustCheck AI and the USA microsite are hidden for now (2026-12-05).
          "/trustlab/",
          "/usa/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
