/**
 * Shared types and URL checks for founder-managed social posts shown on
 * the public Media & Press page. Kept free of server-only imports so the
 * founder form (client) and the server actions can both use it.
 */
export type SocialPlatform = "linkedin" | "instagram";

export const SOCIAL_PLATFORMS: { key: SocialPlatform; label: string }[] = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "instagram", label: "Instagram" },
];

const PLATFORM_HOSTS: Record<SocialPlatform, string[]> = {
  linkedin: ["linkedin.com", "lnkd.in"],
  instagram: ["instagram.com", "instagr.am"],
};

export function isSocialPlatform(value: string): value is SocialPlatform {
  return value === "linkedin" || value === "instagram";
}

/** True when `value` is an http(s) URL on the platform's own domain. */
export function isPlatformUrl(value: string, platform: SocialPlatform): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    return PLATFORM_HOSTS[platform].some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  postUrl: string;
  imageUrl: string | null;
  captionEn: string;
  captionAr: string;
  /** ISO date (YYYY-MM-DD). */
  postedOn: string;
  isActive: boolean;
  createdAt: string;
}

export function mapSocialRow(row: Record<string, unknown>): SocialPost {
  const platform = String(row.platform ?? "");
  return {
    id: row.id as string,
    platform: isSocialPlatform(platform) ? platform : "linkedin",
    postUrl: row.post_url as string,
    imageUrl: (row.image_url as string | null) ?? null,
    captionEn: (row.caption_en as string | null) ?? "",
    captionAr: (row.caption_ar as string | null) ?? "",
    postedOn: row.posted_on as string,
    isActive: row.is_active as boolean,
    createdAt: row.created_at as string,
  };
}
