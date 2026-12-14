"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/lib/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { trackEvent } from "@/lib/analytics/track";
import type { AppLocale } from "@/lib/i18n/config";

export interface DecisionLabsFeaturedCardProps {
  locale: AppLocale;
  href: string;
  icon: React.ReactNode;
  kicker: string;
  title: string;
  body: string;
  ctaLabel: string;
  image?: { src: string; alt: string };
}

/**
 * The flagship featured banner for Decision Labs on the Labs landing
 * page (hierarchy directive, 2026-07-27). Split out as its own client
 * component, mirroring LabsTrackCard, because the parent LabsPage is
 * an async Server Component and cannot pass an inline onClick handler
 * directly to the Link (a Client Component) without a "use client"
 * boundary of its own; doing so previously broke the production build
 * with "Error: Event handlers cannot be passed to Client Component
 * props."
 */
export function DecisionLabsFeaturedCard({ locale, href, icon, kicker, title, body, ctaLabel, image }: DecisionLabsFeaturedCardProps) {
  function handleClick() {
    trackEvent("labs_category_clicked", { locale, category: "scenario" });
  }

  if (image) {
    return (
      <Link
        href={href}
        onClick={handleClick}
        className="group relative block overflow-hidden rounded-2xl border border-primary-200/40 bg-[#06121f] shadow-lg ring-1 ring-black/5 transition-all duration-fast hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <div className="grid desktop:grid-cols-[1.15fr_1fr]">
          <div className="relative aspect-video desktop:aspect-auto desktop:min-h-[340px]">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="(min-width: 1024px) 620px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06121f] via-[#06121f]/20 to-transparent desktop:bg-gradient-to-r desktop:from-transparent desktop:via-transparent desktop:to-[#06121f] rtl:desktop:bg-gradient-to-l" aria-hidden="true" />
          </div>
          <div className="relative flex flex-col justify-center gap-4 p-7 tablet:p-10">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d4a52c]/50 bg-[#d4a52c]/10 px-3 py-1 text-xs font-semibold text-[#f1cf6b]">
              {kicker}
            </span>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300 ring-1 ring-teal-300/30">
                {icon}
              </div>
              <h2 className="font-display text-2xl font-bold text-white tablet:text-3xl">{title}</h2>
            </div>
            <p className="max-w-md text-base text-slate-300">{body}</p>
            <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-500/25 transition-all duration-fast group-hover:gap-3 group-hover:shadow-teal-400/40">
              {ctaLabel}
              <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      onClick={handleClick}
      className="group block overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-br from-surface-tint to-surface p-8 shadow-sm transition-all duration-fast hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 tablet:p-12"
    >
      <Badge variant="primary" className="mb-4">
        {kicker}
      </Badge>
      <div className="flex flex-col items-start gap-6 tablet:flex-row tablet:items-center tablet:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
            {icon}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-text-primary tablet:text-3xl">{title}</h2>
            <p className="mt-2 max-w-xl text-text-secondary">{body}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white transition-transform duration-fast group-hover:gap-3">
          {ctaLabel}
          <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
        </span>
      </div>
    </Link>
  );
}
