import { Lock, Zap, Award, ScrollText, Save, Clock, Gauge, Medal, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { AppLocale } from "@/lib/i18n/config";
import type { LabGatePreview } from "@/lib/labs/gate-previews";

/**
 * Login gate for every lab that records progress, XP, badges or a
 * certificate (Dr. Abeer's decision, 14 Dec 2026). A visitor without an
 * account can browse the labs catalogue, but cannot open a lab: they
 * see this card instead. Progress, XP, badges and certificates belong
 * to an account, so nothing is shown or stored before sign-in.
 *
 * 29 Dec 2026 (task 37): with a `preview` the card first says what the
 * lab is (3 things you practise, time, level, the medal and its bonus
 * XP), then puts "Create a free account" first and "Log in" second.
 * Both carry ?next= so the learner comes back to the same lab (login
 * honours it directly; register remembers it for the first login after
 * the confirmation email). Without a preview (CTF, digital asset labs)
 * the card looks as before, now also with the register return link.
 */
const COPY = {
  eyebrow: { en: "Members only", ar: "للأعضاء فقط" },
  title: { en: "Log in to start this lab", ar: "سجّل دخولك لتبدأ هذا المختبر" },
  previewEyebrow: { en: "Free with a CyberAbeer account", ar: "مجاني بحساب CyberAbeer" },
  previewTitle: { en: "What you will practise", ar: "ما الذي ستتدرّب عليه" },
  body: {
    en: "Labs are free, but they need an account so your work is recorded to you.",
    ar: "المختبرات مجانية، لكنها تحتاج حساباً حتى يُسجَّل إنجازك باسمك.",
  },
  previewBody: {
    en: "Create your free account to play. Your score, XP and medal are saved to you, and you come straight back to this lab.",
    ar: "أنشئ حسابك المجاني لتبدأ. تُحفظ نتيجتك ونقاطك وشارتك باسمك، وتعود مباشرة إلى هذا المختبر.",
  },
  perks: {
    en: ["Your progress is saved", "XP for every step", "Badges you unlock", "A verifiable completion certificate"],
    ar: ["يُحفظ تقدّمك", "نقاط خبرة مع كل خطوة", "شارات تفتحها", "شهادة إتمام قابلة للتحقق"],
  },
  time: { en: "Time", ar: "المدة" },
  level: { en: "Level", ar: "المستوى" },
  levels: {
    beginner: { en: "Beginner", ar: "مبتدئ" },
    intermediate: { en: "Intermediate", ar: "متوسط" },
  },
  medal: { en: "Medal", ar: "الشارة" },
  medalNote: {
    en: (xp: number) => `+${xp} bonus XP at 80% or more`,
    ar: (xp: number) => `+${xp} نقطة خبرة إضافية عند ٨٠٪ أو أكثر`,
  },
  login: { en: "Log in", ar: "تسجيل الدخول" },
  register: { en: "Create a free account", ar: "أنشئ حساباً مجانياً" },
} as const;

const ICONS = [Save, Zap, Award, ScrollText];

export function LabLoginGate({
  locale,
  next,
  preview,
}: {
  locale: AppLocale;
  next: string;
  preview?: LabGatePreview;
}) {
  const nextParam = `?next=${encodeURIComponent(next)}`;
  const loginHref = `/${locale}/login${nextParam}`;
  const registerHref = `/${locale}/register${nextParam}`;

  if (!preview) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-tint text-primary">
            <Lock className="h-7 w-7" aria-hidden />
          </span>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{COPY.eyebrow[locale]}</p>
          <h2 className="font-display text-2xl font-bold">{COPY.title[locale]}</h2>
          <p className="text-text-muted">{COPY.body[locale]}</p>
          <ul className="grid w-full gap-2 text-start sm:grid-cols-2">
            {COPY.perks[locale].map((perk, i) => {
              const Icon = ICONS[i] ?? Save;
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
              <a href={loginHref}>{COPY.login[locale]}</a>
            </Button>
            <Button asChild variant="outline">
              <a href={registerHref}>{COPY.register[locale]}</a>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const facts = [
    { icon: Clock, label: COPY.time[locale], value: preview.time[locale], note: null },
    { icon: Gauge, label: COPY.level[locale], value: COPY.levels[preview.level][locale], note: null },
    { icon: Medal, label: COPY.medal[locale], value: preview.medal[locale], note: COPY.medalNote[locale](preview.medalXp) },
  ];

  return (
    <Card className="mx-auto max-w-2xl" data-testid="lab-gate-preview">
      <CardContent className="flex flex-col gap-6 p-6 tablet:p-8">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Lock className="h-4 w-4 shrink-0" aria-hidden />
            {COPY.previewEyebrow[locale]}
          </p>
          <h2 className="font-display text-2xl font-bold">{COPY.previewTitle[locale]}</h2>
        </div>

        <ul className="flex flex-col gap-3">
          {preview.practise.map((item) => (
            <li key={item.en} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <span>{item[locale]}</span>
            </li>
          ))}
        </ul>

        <dl className="grid gap-3 sm:grid-cols-3">
          {facts.map(({ icon: Icon, label, value, note }) => (
            <div key={label} className="flex min-w-0 items-start gap-3 rounded-lg border border-border px-3 py-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <dt className="text-xs text-text-muted">{label}</dt>
                <dd className="text-sm font-semibold">{value}</dd>
                {note ? <dd className="text-xs text-text-muted">{note}</dd> : null}
              </div>
            </div>
          ))}
        </dl>

        <p className="text-text-muted">{COPY.previewBody[locale]}</p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <a href={registerHref}>{COPY.register[locale]}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={loginHref}>{COPY.login[locale]}</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
