import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { requireFounder } from "@/lib/auth/founder";
import { getSocialPostsForFounder } from "@/lib/media/social";
import { FounderSocialForm } from "@/components/founder/founder-social-form";
import { FounderSocialRowActions } from "@/components/founder/founder-social-row-actions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Founder Social Posts admin. Adds LinkedIn and Instagram posts (link,
 * photo, bilingual caption) that appear as cards on the public Media &
 * Press page. "Hide" unpublishes without deleting.
 */
export default async function FounderSocialPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  await requireFounder(l);
  const posts = await getSocialPostsForFounder();

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-text-primary tablet:text-3xl">Social posts</h1>
      <p className="mt-1 text-sm text-text-muted">
        Add LinkedIn and Instagram posts to the Media & Press page. Paste the post link, add one photo
        and a short caption in English, Arabic, or both.
      </p>

      <div className="mt-6">
        <FounderSocialForm locale={l} />
      </div>

      <h2 className="mt-10 font-display text-lg font-bold text-text-primary">Your posts</h2>
      <div className="mt-3 space-y-4">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 gap-4">
                  {post.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.imageUrl}
                      alt=""
                      className="h-20 w-20 shrink-0 rounded-control border border-border object-cover"
                    />
                  ) : (
                    <div className="h-20 w-20 shrink-0 rounded-control border border-border bg-surface-raised" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{post.platform === "linkedin" ? "LinkedIn" : "Instagram"}</Badge>
                      <Badge variant={post.isActive ? "success" : "danger"}>{post.isActive ? "Live" : "Hidden"}</Badge>
                      <span className="text-xs text-text-muted">{post.postedOn}</span>
                    </div>
                    {post.captionEn && <p className="mt-2 line-clamp-2 text-sm text-text-primary">{post.captionEn}</p>}
                    {post.captionAr && (
                      <p dir="rtl" className="mt-1 line-clamp-2 text-sm text-text-muted">
                        {post.captionAr}
                      </p>
                    )}
                    <a
                      href={post.postUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block break-all text-xs text-primary underline underline-offset-4"
                    >
                      {post.postUrl}
                    </a>
                  </div>
                </div>
                <FounderSocialRowActions locale={l} postId={post.id} isActive={post.isActive} />
              </div>
            </CardContent>
          </Card>
        ))}
        {posts.length === 0 && <p className="text-sm text-text-muted">No posts yet. Use the button above to add one.</p>}
      </div>
    </div>
  );
}
