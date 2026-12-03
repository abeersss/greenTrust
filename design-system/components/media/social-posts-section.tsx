import { ExternalLink, Instagram, Linkedin, Share2 } from "lucide-react";
import type { SocialPost } from "@/lib/media/social-types";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * "On social media" section for the public Media & Press page: designed
 * cards for the founder's LinkedIn and Instagram posts. Renders nothing
 * when there are no active posts. Every card links to the original post.
 */
const COPY = {
  en: {
    heading: "On social media",
    intro: "Photos and updates shared on LinkedIn and Instagram.",
    view: { linkedin: "View on LinkedIn", instagram: "View on Instagram" },
    postOn: { linkedin: "LinkedIn post", instagram: "Instagram post" },
  },
  ar: {
    heading: "على وسائل التواصل",
    intro: "صور وتحديثات تُنشر على لينكدإن وإنستغرام.",
    view: { linkedin: "عرض على لينكدإن", instagram: "عرض على إنستغرام" },
    postOn: { linkedin: "منشور على لينكدإن", instagram: "منشور على إنستغرام" },
  },
} as const;

function formatDate(iso: string, locale: AppLocale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-KW" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const BADGE: Record<SocialPost["platform"], string> = {
  linkedin: "bg-[#0A66C2] text-white",
  instagram: "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white",
};

const PLACEHOLDER: Record<SocialPost["platform"], string> = {
  linkedin: "bg-gradient-to-br from-[#0A66C2] to-[#084a8c]",
  instagram: "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
};

function PlatformIcon({ platform, className }: { platform: SocialPost["platform"]; className?: string }) {
  return platform === "linkedin" ? (
    <Linkedin className={className} aria-hidden="true" />
  ) : (
    <Instagram className={className} aria-hidden="true" />
  );
}

export function SocialPostsSection({ posts, locale }: { posts: SocialPost[]; locale: AppLocale }) {
  if (posts.length === 0) return null;
  const t = COPY[locale];

  return (
    <section className="mt-12" aria-labelledby="social-heading">
      <h2
        id="social-heading"
        className="flex items-center gap-2 font-display text-xl font-semibold text-text-primary"
      >
        <Share2 className="h-5 w-5 text-primary" aria-hidden="true" />
        {t.heading}
      </h2>
      <p className="mt-2 text-text-secondary">{t.intro}</p>

      <ul className="mt-6 grid grid-cols-1 gap-5 tablet:grid-cols-2">
        {posts.map((post) => {
          const primary = locale === "ar" ? post.captionAr || post.captionEn : post.captionEn || post.captionAr;
          const captionLang = primary === post.captionAr && post.captionAr ? "ar" : "en";
          return (
            <li
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-card border border-border bg-surface-raised shadow-sm transition hover:shadow-md"
            >
              <a
                href={post.postUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t.view[post.platform]}`}
                className="relative block aspect-square overflow-hidden"
              >
                {post.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.imageUrl}
                    alt={primary.slice(0, 120) || t.postOn[post.platform]}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className={`flex h-full w-full items-center justify-center ${PLACEHOLDER[post.platform]}`}>
                    <PlatformIcon platform={post.platform} className="h-16 w-16 text-white/90" />
                  </div>
                )}
                <span
                  className={`absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow ${BADGE[post.platform]}`}
                >
                  <PlatformIcon platform={post.platform} className="h-3.5 w-3.5" />
                  {post.platform === "linkedin" ? "LinkedIn" : "Instagram"}
                </span>
              </a>

              <div className="flex flex-1 flex-col p-4 tablet:p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                  <time dateTime={post.postedOn}>{formatDate(post.postedOn, locale)}</time>
                </p>
                {primary && (
                  <p
                    lang={captionLang}
                    dir={captionLang === "ar" ? "rtl" : "ltr"}
                    className="mt-2 line-clamp-4 text-sm text-text-secondary"
                  >
                    {primary}
                  </p>
                )}
                <a
                  href={post.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
                >
                  {t.view[post.platform]}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
