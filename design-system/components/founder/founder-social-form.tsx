"use client";

import * as React from "react";
import { Instagram, Linkedin, Plus, ImagePlus, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { createSocialPost } from "@/lib/actions/founder-social";
import type { SocialPlatform } from "@/lib/media/social-types";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * "Add social post" panel for the Founder dashboard. A designed button
 * opens a card where the founder picks LinkedIn or Instagram, pastes the
 * post link, uploads one photo, and writes a short caption in English
 * and Arabic. The photo is downscaled in the browser before upload so the
 * request stays under the platform payload cap (same approach as Books).
 */
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

const PLATFORM_STYLES: Record<SocialPlatform, { label: string; active: string; icon: React.ReactNode; hint: string }> = {
  linkedin: {
    label: "LinkedIn",
    active: "border-[#0A66C2] bg-[#0A66C2] text-white",
    icon: <Linkedin className="h-5 w-5" aria-hidden="true" />,
    hint: "https://www.linkedin.com/posts/...",
  },
  instagram: {
    label: "Instagram",
    active: "border-transparent bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white",
    icon: <Instagram className="h-5 w-5" aria-hidden="true" />,
    hint: "https://www.instagram.com/p/...",
  },
};

export function FounderSocialForm({ locale }: { locale: AppLocale }) {
  const [open, setOpen] = React.useState(false);
  const [platform, setPlatform] = React.useState<SocialPlatform>("linkedin");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  const today = React.useMemo(() => new Date().toISOString().slice(0, 10), []);

  React.useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  function close() {
    setOpen(false);
    setPreview(null);
    setStatus("idle");
  }

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    setMessage(null);
    try {
      const out = new FormData();
      for (const [key, value] of formData.entries()) {
        if (key === "image" && value instanceof File) {
          if (value.size > 0) out.append(key, await compressImage(value));
        } else {
          out.append(key, value);
        }
      }
      out.set("platform", platform);
      const result = await createSocialPost(locale, out);
      if (result?.status === "success") {
        setStatus("success");
        setMessage("Saved. The post is now live on Media & Press.");
        formRef.current?.reset();
        setPreview(null);
        setOpen(false);
      } else {
        setStatus("error");
        setMessage(result?.message ?? "Could not save the post. Please try again.");
      }
    } catch (err) {
      console.error("createSocialPost submit failed", err);
      setStatus("error");
      setMessage("Could not save the post. Try a smaller photo and try again.");
    }
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMessage(null);
          }}
          className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#0A66C2] via-[#8134AF] to-[#DD2A7B] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition group-hover:bg-white/30">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
          Add social post
          <span className="flex items-center gap-1 opacity-90" aria-hidden="true">
            <Linkedin className="h-4 w-4" />
            <Instagram className="h-4 w-4" />
          </span>
        </button>
        {message && status === "success" && <p className="text-sm text-text-secondary">{message}</p>}
      </div>
    );
  }

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-6 rounded-card border border-border bg-surface-raised p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold text-text-primary">New social post</p>
          <p className="text-sm text-text-muted">Shown as a card on the public Media & Press page.</p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="rounded-full p-2 text-text-muted hover:bg-surface hover:text-text-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div>
        <p className="text-sm font-medium text-text-primary">Platform</p>
        <div className="mt-2 grid grid-cols-2 gap-3" role="group" aria-label="Platform">
          {(Object.keys(PLATFORM_STYLES) as SocialPlatform[]).map((key) => {
            const s = PLATFORM_STYLES[key];
            const selected = platform === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setPlatform(key)}
                className={`flex items-center justify-center gap-2 rounded-control border px-4 py-3 text-sm font-semibold transition ${
                  selected ? s.active : "border-border bg-surface text-text-secondary hover:bg-surface-raised"
                }`}
              >
                {s.icon}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label htmlFor="social-postUrl">Post link</Label>
        <Input
          id="social-postUrl"
          name="postUrl"
          type="url"
          dir="ltr"
          required
          placeholder={PLATFORM_STYLES[platform].hint}
        />
      </div>

      <div>
        <Label htmlFor="social-image">Photo</Label>
        <label
          htmlFor="social-image"
          className="mt-1 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-control border border-dashed border-border bg-surface p-4 text-center text-sm text-text-muted hover:bg-surface-raised"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Selected photo preview" className="h-40 w-40 rounded-control object-cover" />
          ) : (
            <>
              <ImagePlus className="h-6 w-6" aria-hidden="true" />
              <span>Choose a photo (optional)</span>
            </>
          )}
        </label>
        <input id="social-image" name="image" type="file" accept="image/*" className="sr-only" onChange={onPickImage} />
      </div>

      <div className="grid gap-4 tablet:grid-cols-2">
        <div>
          <Label htmlFor="social-captionEn">Caption (English)</Label>
          <Textarea id="social-captionEn" name="captionEn" rows={4} maxLength={600} />
        </div>
        <div dir="rtl">
          <Label htmlFor="social-captionAr">الوصف (بالعربية)</Label>
          <Textarea id="social-captionAr" name="captionAr" rows={4} maxLength={600} dir="rtl" />
        </div>
      </div>

      <div className="max-w-xs">
        <Label htmlFor="social-postedOn">Date of the post</Label>
        <Input id="social-postedOn" name="postedOn" type="date" defaultValue={today} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={status === "loading"}>
          Publish post
        </Button>
        <Button type="button" variant="ghost" onClick={close} disabled={status === "loading"}>
          Cancel
        </Button>
        {message && (
          <p className={`text-sm ${status === "error" ? "text-danger-600" : "text-text-secondary"}`}>{message}</p>
        )}
      </div>
    </form>
  );
}
