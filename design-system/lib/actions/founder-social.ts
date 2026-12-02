"use server";

import { revalidatePath } from "next/cache";
import { requireFounder } from "@/lib/auth/founder";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uploadMediaFile } from "@/lib/storage/upload-media";
import { isPlatformUrl, isSocialPlatform } from "@/lib/media/social-types";
import type { AppLocale } from "@/lib/i18n/config";
import { actionError, actionSuccess, type ActionResult } from "./types";

/**
 * Founder actions for social posts on the public Media & Press page.
 * requireFounder() runs first on every action; RLS (migration 034)
 * enforces the same rule at the database. The link must be on the
 * chosen platform's own domain, so a card can never point somewhere
 * unexpected.
 */
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_CAPTION = 600;

function revalidateSocial(locale: AppLocale) {
  revalidatePath(`/${locale}/founder/social`);
  revalidatePath("/en/media");
  revalidatePath("/ar/media");
}

export async function createSocialPost(locale: AppLocale, formData: FormData): Promise<ActionResult<void>> {
  await requireFounder(locale);

  const platform = String(formData.get("platform") ?? "");
  const postUrl = String(formData.get("postUrl") ?? "").trim();
  const captionEn = String(formData.get("captionEn") ?? "").trim();
  const captionAr = String(formData.get("captionAr") ?? "").trim();
  const postedOnRaw = String(formData.get("postedOn") ?? "").trim();

  if (!isSocialPlatform(platform)) return actionError("Choose LinkedIn or Instagram.");
  if (!postUrl) return actionError("The post link is required.");
  if (!isPlatformUrl(postUrl, platform)) {
    return actionError(`The link must be a ${platform === "linkedin" ? "LinkedIn" : "Instagram"} URL.`);
  }
  if (!captionEn && !captionAr) return actionError("Add a caption in English, Arabic, or both.");
  if (captionEn.length > MAX_CAPTION || captionAr.length > MAX_CAPTION) {
    return actionError(`Captions can be at most ${MAX_CAPTION} characters.`);
  }
  const postedOn = /^\d{4}-\d{2}-\d{2}$/.test(postedOnRaw) ? postedOnRaw : new Date().toISOString().slice(0, 10);

  const image = formData.getAll("image").find((f): f is File => f instanceof File && f.size > 0);
  if (image) {
    if (!image.type.startsWith("image/")) return actionError("The photo must be an image file.");
    if (image.size > MAX_IMAGE_BYTES) return actionError("The photo is too large. Use one under 8 MB.");
  }

  try {
    const supabase = await createSupabaseServerClient();
    const imageUrl = image ? await uploadMediaFile(supabase, "social", image) : null;
    const { error } = await supabase.from("social_posts").insert({
      platform,
      post_url: postUrl,
      image_url: imageUrl,
      caption_en: captionEn,
      caption_ar: captionAr,
      posted_on: postedOn,
    });
    if (error) throw error;
  } catch (err) {
    console.error("createSocialPost failed", err);
    return actionError("Could not save the post. Check that migration 034 has been run, then try again.");
  }

  revalidateSocial(locale);
  return actionSuccess();
}

export async function toggleSocialPost(
  locale: AppLocale,
  postId: string,
  isActive: boolean
): Promise<ActionResult<void>> {
  await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("social_posts").update({ is_active: isActive }).eq("id", postId);
    if (error) throw error;
  } catch (err) {
    console.error("toggleSocialPost failed", err);
    return actionError("Could not update the post. Please try again.");
  }
  revalidateSocial(locale);
  return actionSuccess();
}

export async function deleteSocialPost(locale: AppLocale, postId: string): Promise<ActionResult<void>> {
  await requireFounder(locale);
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("social_posts").delete().eq("id", postId);
    if (error) throw error;
  } catch (err) {
    console.error("deleteSocialPost failed", err);
    return actionError("Could not delete the post. Please try again.");
  }
  revalidateSocial(locale);
  return actionSuccess();
}
