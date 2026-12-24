import { Check, Lock, Award, Globe, FileSearch, KeyRound } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { pick } from "@/lib/challenges/bilingual";
import type { AppLocale } from "@/lib/i18n/config";
import type { CtfCategory, CtfChallenge } from "@/lib/ctf/types";

const CATEGORY_ICON: Record<CtfCategory, typeof Globe> = {
  web: Globe,
  forensics: FileSearch,
  crypto: KeyRound,
};

const copy = {
  heading: { en: "Your CTF Path", ar: "مسارك في CTF" },
  subheading: {
    en: "Six flags, one certificate. Play them in any order -- the path fills in as you go.",
    ar: "ستة أعلام، شهادة واحدة. العب بأي ترتيب تريد — يمتلئ المسار كلما تقدمت.",
  },
  certificateNode: { en: "Certificate", ar: "الشهادة" },
  certificateLockedHint: {
    en: "Unlocks once all six flags are captured",
    ar: "يُفتح بعد جمع الأعلام الستة",
  },
  claimCta: { en: "Claim your certificate →", ar: "احصل على شهادتك ←" },
  viewCta: { en: "View your certificate →", ar: "عرض شهادتك ←" },
  completedLabel: { en: "Captured", ar: "تم جمعه" },
} as const;

interface CtfPathRailProps {
  locale: AppLocale;
  /** All 6 challenges in fixed display order (web, forensics, crypto). */
  challenges: CtfChallenge[];
  completedBadgeKeys: string[];
  allComplete: boolean;
  certificateReference: string | null;
  signedIn: boolean;
}

/**
 * "CTF Path" progress rail (CTF 2.0 Phase 2, founder reference image:
 * a connected node rail showing progression through the CTF track
 * ending in a certificate). Replaces the old single-line text banner
 * on /labs/ctf with a real visual path: one node per challenge plus a
 * 7th node for the certificate itself, connected by a line that fills
 * in as flags are captured.
 *
 * Deliberately does NOT gate challenge nodes as locked -- all 6 flags
 * are playable in any order (matches the existing category-grid page
 * below, which has never gated challenges by prior completion). Only
 * the certificate node has a real locked/unlocked state, since a
 * certificate genuinely requires all six badges server-side
 * (issueCertificate, lib/actions/certificate.ts).
 *
 * Hidden entirely for a signed-out visitor (same policy as the banner
 * it replaces) -- an anonymous visitor browsing challenge cards has
 * nothing to track yet.
 */
export function CtfPathRail({
  locale,
  challenges,
  completedBadgeKeys,
  allComplete,
  certificateReference,
  signedIn,
}: CtfPathRailProps) {
  if (!signedIn) return null;

  const completedSet = new Set(completedBadgeKeys);
  const nodes = challenges.map((challenge) => ({
    key: challenge.badge.key,
    slug: challenge.slug,
    title: pick(challenge.title, locale),
    category: challenge.category,
    complete: completedSet.has(challenge.badge.key),
  }));

  return (
    <section className="mx-auto mb-12 max-w-4xl rounded-xl border border-border bg-surface p-6 shadow-sm tablet:p-8">
      <h2 className="text-center font-display text-lg font-bold text-text-primary">{pick(copy.heading, locale)}</h2>
      <p className="mx-auto mt-1 max-w-md text-center text-sm text-text-secondary">{pick(copy.subheading, locale)}</p>

      {/* Layout fix (2026-12-24, CEO screenshot): on phones each step used
          to be a flex ROW, so the connector stroke floated beside the
          circle instead of joining it to the next one. Phones now get a
          vertical timeline (circle + title side by side, a stroke under
          each circle's centre); from 1024px the horizontal rail (at
          tablet widths it was too narrow for its connector strokes). */}
      <ol className="mx-auto mt-8 flex w-full max-w-xs flex-col desktop:max-w-none desktop:flex-row desktop:items-start desktop:justify-between">
        {nodes.map((node, i) => {
          const CategoryIcon = CATEGORY_ICON[node.category];
          const isLastChallenge = i === nodes.length - 1;
          return (
            <li key={node.key} className="flex flex-col desktop:flex-1 desktop:flex-row desktop:items-start">
              <div className="desktop:w-[5.5rem] desktop:shrink-0">
                <Link
                  href={`/labs/ctf/${node.slug}`}
                  className="group flex items-center gap-3 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary desktop:flex-col desktop:gap-1.5"
                  title={node.title}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      node.complete
                        ? "border-success-500 bg-success-500 text-white"
                        : "border-border-strong bg-surface text-text-secondary group-hover:border-primary group-hover:text-primary"
                    }`}
                  >
                    {node.complete ? (
                      <Check className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <CategoryIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={`text-start text-sm font-semibold leading-snug text-text-primary group-hover:text-primary desktop:max-w-[5.5rem] desktop:text-center desktop:text-[11px] desktop:font-medium desktop:leading-tight desktop:text-text-secondary ${
                      locale === "ar" ? "font-display" : ""
                    }`}
                  >
                    {node.title}
                  </span>
                </Link>
              </div>
              {/* Connector line: a 2px-wide vertical stroke on mobile
                  (stacked layout), a 2px-tall horizontal stroke that
                  grows to fill the gap between nodes on tablet+ (row
                  layout). Pure Tailwind, deliberately no inline style:
                  an earlier version set width/height via inline style,
                  which always wins the cascade over the desktop:h-0.5/
                  desktop:flex-1 utilities below and silently broke the
                  horizontal line at desktop widths. */}
              <div
                className={`my-0.5 ms-[23px] h-5 w-0.5 shrink-0 rounded-full desktop:mx-1 desktop:my-0 desktop:mt-[23px] desktop:h-0.5 desktop:w-auto desktop:flex-1 ${
                  node.complete ? "bg-success-500" : "bg-border"
                }`}
                aria-hidden="true"
              />
            </li>
          );
        })}

        {/* Certificate node -- the 7th stop on the path */}
        <li className="flex flex-col desktop:w-[5.5rem] desktop:shrink-0 desktop:items-center">
          {allComplete && certificateReference ? (
            <Link
              href={`/certificate/${certificateReference}`}
              className="group flex items-center gap-3 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary desktop:flex-col desktop:gap-1.5"
            >
              <span className="flex h-10 w-10 shrink-0 desktop:h-11 desktop:w-11 items-center justify-center rounded-full border-2 border-yellow-500 bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-600 text-yellow-900 shadow-sm">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-start text-sm font-bold leading-snug text-primary desktop:max-w-[6rem] desktop:text-center desktop:text-[11px] desktop:font-semibold desktop:leading-tight">
                {pick(copy.certificateNode, locale)}
              </span>
            </Link>
          ) : allComplete ? (
            <Link
              href="/labs/ctf/certificate"
              className="group flex items-center gap-3 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary desktop:flex-col desktop:gap-1.5"
            >
              <span className="flex h-10 w-10 shrink-0 desktop:h-11 desktop:w-11 animate-pulse items-center justify-center rounded-full border-2 border-yellow-500 bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-600 text-yellow-900 shadow-sm">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-start text-sm font-bold leading-snug text-primary desktop:max-w-[6rem] desktop:text-center desktop:text-[11px] desktop:font-semibold desktop:leading-tight">
                {pick(copy.certificateNode, locale)}
              </span>
            </Link>
          ) : (
            /* Locked state (fewer than 6 flags captured): still a real
               link, not an inert div. An earlier version rendered this
               as a plain <div title="..."> -- the only feedback on
               click was a native browser tooltip, which is invisible
               on mobile/tap and easy to miss on desktop, so the node
               looked broken/unresponsive even though it was working
               as designed. Now it always navigates to the certificate
               page, which shows the real "X/6 captured" progress and
               explains exactly what's left -- clicking a locked node
               is never a dead end. */
            <Link
              href="/labs/ctf/certificate"
              className="group flex items-center gap-3 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary desktop:flex-col desktop:gap-1.5"
              title={pick(copy.certificateLockedHint, locale)}
            >
              <span className="flex h-10 w-10 shrink-0 desktop:h-11 desktop:w-11 items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-surface text-text-muted transition-colors group-hover:border-primary group-hover:text-primary">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-start text-sm font-semibold leading-snug text-text-muted group-hover:text-primary desktop:max-w-[6rem] desktop:text-center desktop:text-[11px] desktop:font-medium desktop:leading-tight">
                {pick(copy.certificateNode, locale)}
              </span>
            </Link>
          )}
        </li>
      </ol>

      {allComplete && (
        <p className="mt-6 text-center">
          <Link
            href={certificateReference ? `/certificate/${certificateReference}` : "/labs/ctf/certificate"}
            className="text-sm font-semibold text-primary hover:underline"
          >
            {certificateReference ? pick(copy.viewCta, locale) : pick(copy.claimCta, locale)}
          </Link>
        </p>
      )}
    </section>
  );
}
