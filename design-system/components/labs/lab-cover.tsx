import Image from "next/image";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Cinematic cover banner shown at the top of every lab page (Dr. Abeer,
 * 14 Dec 2026: give each lab "soul and flavour" so it feels real). The
 * image sets the scene; the lab itself stays a realistic workstation.
 * Shown to signed-out visitors too, above the login gate, as a teaser.
 */
export interface LabCoverProps {
  locale: AppLocale;
  src: string;
  alt: { en: string; ar: string };
  track: { en: string; ar: string };
  title: { en: string; ar: string };
  tagline: { en: string; ar: string };
}

export function LabCover({ locale, src, alt, track, title, tagline }: LabCoverProps) {
  return (
    <div
      className="relative mb-6 overflow-hidden rounded-2xl bg-[#0b2530] shadow-lg"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="relative aspect-[16/8] w-full tablet:aspect-[21/7]">
        <Image
          src={src}
          alt={alt[locale]}
          fill
          priority
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06141b] via-[#06141b]/45 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 tablet:p-8">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#d4a52c]/60 bg-black/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#f2d27a] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" aria-hidden />
            {track[locale]}
          </p>
          <h1 className="font-display text-2xl font-bold text-white drop-shadow tablet:text-4xl">{title[locale]}</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/80 tablet:text-base">{tagline[locale]}</p>
        </div>
      </div>
    </div>
  );
}
