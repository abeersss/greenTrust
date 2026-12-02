"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { updateBook } from "@/lib/actions/founder-books";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Founder "edit a book" panel. Opens under a book row and lets the
 * founder change every field of both editions: title, description,
 * Amazon link, and the cover images (keep or remove existing ones, add
 * new ones, up to 4 per edition). New images are compressed in the
 * browser before upload, same as the "Add a book" form, so the request
 * stays under the platform's payload cap.
 */
const MAX_IMAGES = 4;
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

export interface EditableBook {
  id: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  amazonUrlEn: string;
  amazonUrlAr: string;
  imageUrlsEn: string[];
  imageUrlsAr: string[];
}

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

function ImageKeeper({
  label,
  urls,
  onRemove,
}: {
  label: string;
  urls: string[];
  onRemove: (url: string) => void;
}) {
  if (urls.length === 0) return null;
  return (
    <div>
      <p className="text-xs text-text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {urls.map((url) => (
          <div key={url} className="w-24">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-28 w-24 rounded-control border border-border object-cover" />
            <button
              type="button"
              onClick={() => onRemove(url)}
              className="mt-1 w-full rounded-control border border-border px-2 py-1 text-xs text-danger-600 hover:bg-surface-raised"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FounderBookEditor({ locale, book }: { locale: AppLocale; book: EditableBook }) {
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = React.useState<string | null>(null);
  const [keepEn, setKeepEn] = React.useState<string[]>(book.imageUrlsEn);
  const [keepAr, setKeepAr] = React.useState<string[]>(book.imageUrlsAr);
  const formRef = React.useRef<HTMLFormElement>(null);

  function openEditor() {
    setKeepEn(book.imageUrlsEn);
    setKeepAr(book.imageUrlsAr);
    setStatus("idle");
    setMessage(null);
    setOpen(true);
  }

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    setMessage(null);
    try {
      const out = new FormData();
      for (const [key, value] of formData.entries()) {
        if ((key === "imagesEn" || key === "imagesAr") && value instanceof File) {
          if (value.size > 0) out.append(key, await compressImage(value));
        } else {
          out.append(key, value);
        }
      }
      out.set("keepImagesEn", JSON.stringify(keepEn));
      out.set("keepImagesAr", JSON.stringify(keepAr));
      const result = await updateBook(locale, book.id, out);
      if (result?.status === "success") {
        setStatus("success");
        setMessage("Saved. Changes are live on the public Books page.");
        formRef.current?.reset();
        setOpen(false);
      } else {
        setStatus("error");
        setMessage(result?.message ?? "Could not save the changes. Please try again.");
      }
    } catch (err) {
      console.error("updateBook submit failed", err);
      setStatus("error");
      setMessage("Could not save the changes. If you added images, try fewer or smaller files and try again.");
    }
  }

  if (!open) {
    return (
      <div className="mt-4 flex items-center gap-3">
        <Button type="button" variant="secondary" size="sm" onClick={openEditor}>
          Edit
        </Button>
        {message && status === "success" && <p className="text-sm text-text-secondary">{message}</p>}
      </div>
    );
  }

  const fid = `edit-${book.id}`;

  return (
    <form ref={formRef} action={handleSubmit} className="mt-4 space-y-6 border-t border-border pt-4">
      <p className="text-sm font-semibold text-text-primary">Edit book</p>
      <div className="grid gap-6 tablet:grid-cols-2">
        <div className="space-y-4 rounded-control border border-border p-4">
          <p className="text-sm font-semibold text-text-primary">English edition</p>
          <div>
            <Label htmlFor={`${fid}-titleEn`}>Title</Label>
            <Input id={`${fid}-titleEn`} name="titleEn" defaultValue={book.titleEn} required />
          </div>
          <div>
            <Label htmlFor={`${fid}-descriptionEn`}>Description</Label>
            <Textarea id={`${fid}-descriptionEn`} name="descriptionEn" rows={5} defaultValue={book.descriptionEn} required />
          </div>
          <div>
            <Label htmlFor={`${fid}-amazonUrlEn`}>Amazon link</Label>
            <Input id={`${fid}-amazonUrlEn`} name="amazonUrlEn" type="url" defaultValue={book.amazonUrlEn} required />
          </div>
          <ImageKeeper
            label="Current cover images"
            urls={keepEn}
            onRemove={(u) => setKeepEn((prev) => prev.filter((x) => x !== u))}
          />
          <div>
            <Label htmlFor={`${fid}-imagesEn`}>
              Add cover images (up to {MAX_IMAGES} in total, {keepEn.length} kept)
            </Label>
            <Input id={`${fid}-imagesEn`} name="imagesEn" type="file" accept="image/*" multiple />
          </div>
        </div>

        <div className="space-y-4 rounded-control border border-border p-4" dir="rtl">
          <p className="text-sm font-semibold text-text-primary">النسخة العربية</p>
          <div>
            <Label htmlFor={`${fid}-titleAr`}>العنوان</Label>
            <Input id={`${fid}-titleAr`} name="titleAr" defaultValue={book.titleAr} required dir="rtl" />
          </div>
          <div>
            <Label htmlFor={`${fid}-descriptionAr`}>الوصف</Label>
            <Textarea id={`${fid}-descriptionAr`} name="descriptionAr" rows={5} defaultValue={book.descriptionAr} required dir="rtl" />
          </div>
          <div>
            <Label htmlFor={`${fid}-amazonUrlAr`}>رابط أمازون</Label>
            <Input id={`${fid}-amazonUrlAr`} name="amazonUrlAr" type="url" defaultValue={book.amazonUrlAr} required dir="ltr" />
          </div>
          <ImageKeeper
            label="الصور الحالية"
            urls={keepAr}
            onRemove={(u) => setKeepAr((prev) => prev.filter((x) => x !== u))}
          />
          <div>
            <Label htmlFor={`${fid}-imagesAr`}>
              إضافة صور غلاف (حتى {MAX_IMAGES} في المجموع، المحتفظ بها {keepAr.length})
            </Label>
            <Input id={`${fid}-imagesAr`} name="imagesAr" type="file" accept="image/*" multiple />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={status === "loading"}>
          Save changes
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={status === "loading"}>
          Cancel
        </Button>
        {message && (
          <p className={`text-sm ${status === "error" ? "text-danger-600" : "text-text-secondary"}`}>{message}</p>
        )}
      </div>
    </form>
  );
}
