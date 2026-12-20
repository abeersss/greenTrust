import type { ReactNode } from "react";
import { Crown, FlaskConical, Languages, Award } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LabLoginGate } from "@/components/labs/lab-login-gate";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLabsPremiumAccess } from "@/lib/labs/premium";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Gate for PREMIUM labs (backlog task 27). Free labs keep using
 * LabLoginGate directly; a premium lab page wraps its lab in this:
 *
 *   <PremiumLabGate locale={l} path={`/${l}/challenge/network-castle`}
 *                   preview={<CastleTeaser locale={l} />}>
 *     <NetworkCastleLab locale={l} />
 *   </PremiumLabGate>
 *
 *   signed out                    -> LabLoginGate (log in, back via ?next=)
 *   signed in, no Labs Premium    -> optional preview + "Unlock with Labs Premium"
 *                                    card linking to /checkout/labs-premium
 *   subscriber (or founder)       -> the lab itself (children)
 *
 * Decided on the server for every request; the lab's code is only
 * rendered for users with access. The children are never sent to the
 * browser otherwise.
 */
const COPY = {
  eyebrow: { en: "Labs Premium", ar: "المختبرات المميزة" },
  title: { en: "This is a Labs Premium lab", ar: "هذا مختبر من المختبرات المميزة" },
  body: {
    en: "Premium labs are longer, exam-level missions. Every Decision Lab, CTF challenge and article stays free.",
    ar: "المختبرات المميزة مهام أطول بمستوى الاختبارات المهنية. تبقى جميع مختبرات القرار وتحديات CTF والمقالات مجانية.",
  },
  perks: {
    en: ["Advanced, exam-level labs", "XP and badges on your account", "Arabic and English"],
    ar: ["مختبرات متقدمة بمستوى الاختبارات", "نقاط خبرة وأوسمة في حسابك", "بالعربية والإنجليزية"],
  },
  unlock: { en: "Unlock with Labs Premium", ar: "افتحه مع المختبرات المميزة" },
  free: { en: "Play the free labs", ar: "جرّب المختبرات المجانية" },
  previewLabel: { en: "Preview", ar: "معاينة" },
} as const;

const PERK_ICONS = [FlaskConical, Award, Languages];

export function PremiumUnlockCard({ locale }: { locale: AppLocale }) {
  return (
    <Card className="mx-auto max-w-xl border-primary" data-testid="premium-unlock">
      <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-tint text-primary">
          <Crown className="h-7 w-7" aria-hidden />
        </span>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">{COPY.eyebrow[locale]}</p>
        <h2 className="font-display text-2xl font-bold">{COPY.title[locale]}</h2>
        <p className="text-text-muted">{COPY.body[locale]}</p>
        <ul className="grid w-full gap-2 text-start sm:grid-cols-3">
          {COPY.perks[locale].map((perk, i) => {
            const Icon = PERK_ICONS[i] ?? Award;
            return (
              <li key={perk} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                {perk}
              </li>
            );
          })}
        </ul>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild>
            <a href={`/${locale}/checkout/labs-premium`}>{COPY.unlock[locale]}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/${locale}/labs/decision-labs`}>{COPY.free[locale]}</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export async function PremiumLabGate({
  locale,
  path,
  preview,
  children,
}: {
  locale: AppLocale;
  /** Path of the lab page, e.g. "/en/challenge/network-castle" (login returns here). */
  path: string;
  /** Optional teaser shown above the unlock card to signed-in users without Premium. */
  preview?: ReactNode;
  children: ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <LabLoginGate locale={locale} next={path} />;

  const access = await getLabsPremiumAccess(user.id);
  if (access.active) return <>{children}</>;

  return (
    <div className="flex flex-col gap-6">
      {preview ? (
        <section aria-label={COPY.previewLabel[locale]} className="relative">
          <span className="absolute end-3 top-3 z-10 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-primary shadow-sm">
            {COPY.previewLabel[locale]}
          </span>
          {preview}
        </section>
      ) : null}
      <PremiumUnlockCard locale={locale} />
    </div>
  );
}
