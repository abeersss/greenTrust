import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapSocialRow, type SocialPost } from "@/lib/media/social-types";

const COLUMNS = "id, platform, post_url, image_url, caption_en, caption_ar, posted_on, is_active, created_at";

/**
 * Active social posts for the public Media & Press page, newest first.
 * Returns an empty list (so the section simply does not render) if the
 * table is missing or the read fails, so the page never breaks before
 * migration 034 has been run.
 */
export async function getSocialPosts(limit = 12): Promise<SocialPost[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("social_posts")
      .select(COLUMNS)
      .eq("is_active", true)
      .order("posted_on", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => mapSocialRow(row as Record<string, unknown>));
  } catch (err) {
    console.error("getSocialPosts failed", err);
    return [];
  }
}

/** Every social post (active or hidden) for the Founder admin page. */
export async function getSocialPostsForFounder(): Promise<SocialPost[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("social_posts")
      .select(COLUMNS)
      .order("posted_on", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => mapSocialRow(row as Record<string, unknown>));
  } catch (err) {
    console.error("getSocialPostsForFounder failed", err);
    return [];
  }
}
