import { GraduationCap } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import type { AppLocale } from "@/lib/i18n/config";
import { CERT_DOMAINS, CERT_NAMES, type CpeActivity } from "@/lib/cpe/alignment";

/**
 * Small card on every lab, CTF and course page (31 Dec 2026): says the
 * activity is CPE-eligible (self-reported) and which CISSP, CISM and CISA
 * domains it practises. Rules and sources live in lib/cpe/alignment.ts.
 */
const copy = {
  heading: { en: "CPE eligible · Certification alignment", ar: "مؤهَّل لساعات CPE · التوافق مع الشهادات" },
  body: {
    en: "CISSP, CISM and CISA holders can report the time they actually spend here as CPE, in quarter-hour steps.",
    ar: "يمكن لحاملي شهادات CISSP وCISM وCISA تسجيل الوقت الذي يقضونه فعلاً هنا كساعات CPE، بخطوات ربع ساعة.",
  },
  hours: {
    en: (h: number) => `Full course: ${h} hours. Attending all of it can count as up to ${h} CPEs.`,
    ar: (h: number) => `الدورة كاملة: ${h} ساعة. حضورها كاملة يمكن أن يُحتسب حتى ${h} ساعة CPE.`,
  },
  domain: { en: "Domain", ar: "المجال" },
  how: { en: "How to claim CPEs", ar: "كيف تسجّل ساعات CPE" },
};

export function CpeAlignmentCard({
  locale,
  alignment,
  courseHours,
  body,
  className,
}: {
  locale: AppLocale;
  alignment: Pick<CpeActivity, "CISSP" | "CISM" | "CISA">;
  courseHours?: number;
  /** Replaces the default line (used on certificates). */
  body?: string;
  className?: string;
}) {
  return (
    <section
      aria-labelledby="cpe-card-h"
      className={`rounded-card border border-border bg-surface p-5 tablet:p-6 ${className ?? ""}`}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="flex items-start gap-3">
        <GraduationCap className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="cpe-card-h" className="font-display text-lg font-semibold text-text-primary">{copy.heading[locale]}</h2>
          <p className="mt-1 text-sm text-text-secondary">{body ?? (courseHours ? copy.hours[locale](courseHours) : copy.body[locale])}</p>
          <dl className="mt-4 space-y-3">
            {CERT_NAMES.filter((c) => alignment[c].length > 0).map((c) => (
              <div key={c} className="flex flex-col gap-1.5 tablet:flex-row tablet:items-baseline tablet:gap-3">
                <dt className="w-16 shrink-0 text-sm font-bold text-text-primary" dir="ltr">{c}</dt>
                <dd className="flex flex-wrap gap-2">
                  {alignment[c].map((d) => (
                    <span key={d} className="rounded-full border border-border-strong bg-surface-tint px-3 py-1 text-xs text-text-primary">
                      {copy.domain[locale]} {d}: {CERT_DOMAINS[c].domains[d]![locale]}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <Link href="/cpe" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            {copy.how[locale]}
          </Link>
        </div>
      </div>
    </section>
  );
}
