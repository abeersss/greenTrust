"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/lib/i18n/navigation";
import { trackEvent } from "@/lib/analytics/track";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/lib/i18n/config";

export type LabsTrackCategory = "scenario" | "ctf" | "quick_check";

export interface LabsTrackCardProps {
  locale: AppLocale;
  category: LabsTrackCategory;
  href: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  ctaLabel: string;
  accent: "primary" | "accent" | "success";
  image?: { src: string; alt: string };
}

const accentClasses: Record<LabsTrackCardProps["accent"], string> = {
  primary: "bg-primary-50 text-primary-700 group-hover:bg-primary-100",
  accent: "bg-accent/10 text-accent group-hover:bg-accent/20",
  success: "bg-success-50 text-success-600 group-hover:bg-success-100",
};

/**
* Production UX fix (2026-07-27): the three "learning mode" cards on
* the CyberAbeer Labs landing page previously rendered as plain,
* non-interactive Cards, even though the design made them look like
* navigation. This component is the fix: the entire card is a single
* Link, so there is exactly one interactive element and one tab stop
* per card, with a visible hover/focus-visible state on desktop and an
* active/pressed state on tap, driven by Tailwind's group and
* focus-visible utilities rather than JavaScript. Fires
* labs_category_clicked with the category for analytics.
*/
export function LabsTrackCard({ locale, category, href, icon, title, body, ctaLabel, accent, image }: LabsTrackCardProps) {
  function handleClick() {
    trackEvent("labs_category_clicked", { locale, category });
  }

if (image) {
  const glow = accent === "success" ? "group-hover:shadow-emerald-500/25" : "group-hover:shadow-violet-500/25";
  const chip = accent === "success" ? "bg-emerald-400/15 text-emerald-300 ring-emerald-300/30" : "bg-violet-400/15 text-violet-300 ring-violet-300/30";
  return (
    <Link
      href={href}
      onClick={handleClick}
      className={cn(
        "group block overflow-hidden rounded-2xl border border-white/10 bg-[#081525] text-start shadow-md",
        "transition-all duration-fast hover:-translate-y-1 hover:shadow-xl",
        glow,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      )}
    >
      <div className="relative aspect-video overflow-hidden">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081525] via-transparent to-transparent" aria-hidden="true" />
        <div className={cn("absolute bottom-3 start-4 flex h-10 w-10 items-center justify-center rounded-lg ring-1 backdrop-blur", chip)}>
          {icon}
        </div>
      </div>
      <div className="p-5 pt-3">
        <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
        <p className="mt-2 text-sm text-slate-300">{body}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-300 transition-all duration-fast group-hover:gap-2">
          {ctaLabel}
          <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
        </span>
      </div>
    </Link>
  );
}

return (
  <Link
    href={href}
    onClick={handleClick}
    className={cn(
      "group block rounded-lg border border-border bg-surface p-6 text-start",
      "shadow-sm transition-all duration-fast",
      "hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md",
      "active:translate-y-0 active:shadow-sm",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      )}
    >
  <div
    className={cn(
      "mb-4 flex h-11 w-11 items-center justify-center rounded-md transition-colors duration-fast",
      accentClasses[accent]
      )}
    >
    {icon}
  </div>
  <h3 className="font-display text-lg font-semibold text-text-primary">{title}</h3>
  <p className="mt-2 text-sm text-text-secondary">{body}</p>
  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary transition-transform duration-fast group-hover:gap-2">
    {ctaLabel}
  <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
  </span>
  </Link>
  );
}
