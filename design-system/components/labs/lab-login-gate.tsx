import { Lock, Zap, Award, ScrollText, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Login gate for every lab that records progress, XP, badges or a
 * certificate (Dr. Abeer's decision, 14 Dec 2026). A visitor without an
 * account can browse the labs catalogue, but cannot open a lab: they
 * see this card instead, with Log in (returning to the same lab via
 * ?next=) and Create account. Progress, XP, badges and certificates
 * belong to an account, so nothing is shown or stored before sign-in.
 */
const COPY = {
  eyebrow: { en: "Members only", ar: "للأعضاء فقط" },
  title: { en: "Log in to start this lab", ar: "سجّل دخولك لتبدأ هذا المختبر" },
  body: {
    en: "Labs are free, but they need an account so your work is recorded to you.",
    ar: "المختبرات مجانية، لكنها تحتاج حساباً حتى يُسجَّل إنجازك باسمك.",
  },
  perks: {
    en: ["Your progress is saved", "XP for every step", "Badges you unlock", "A verifiable completion certificate"],
    ar: ["يُحفظ تقدّمك", "نقاط خبرة مع كل خطوة", "شارات تفتحها", "شهادة إتمام قابلة للتحقق"],
  },
  login: { en: "Log in", ar: "تسجيل الدخول" },
  register: { en: "Create a free account", ar: "أنشئ حساباً مجانياً" },
} as const;

const ICONS = [Save, Zap, Award, ScrollText];

export function LabLoginGate({ locale, next }: { locale: AppLocale; next: string }) {
  const loginHref = `/${locale}/login?next=${encodeURIComponent(next)}`;
  const registerHref = `/${locale}/register`;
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
