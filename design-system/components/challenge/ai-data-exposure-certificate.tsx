"use client";

import * as React from "react";
import { useRouter } from "@/lib/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CyberAbeerSeal } from "@/components/certificate/cyberabeer-seal";
import { issueAiDataExposureCertificate } from "@/lib/actions/certificate";
import { trackEvent } from "@/lib/analytics/track";
import { pick } from "@/lib/challenges/bilingual";
import type { SendMode } from "@/lib/challenges/ai-data-exposure";
import type { AppLocale } from "@/lib/i18n/config";

const copy = {
  heading: { en: "You earned a CyberAbeer certificate", ar: "حصلت على شهادة من CyberAbeer" },
  body: {
    en: "Your certificate carries your registered name, what you achieved and the CyberAbeer gold stamp. Anyone can verify it on cyberabeer.com.",
    ar: "تحمل شهادتك اسمك المسجّل وما أنجزته وختم CyberAbeer الذهبي، ويمكن لأي شخص التحقق منها على cyberabeer.com.",
  },
  loginCta: { en: "Log in to get your certificate", ar: "سجّل الدخول لتحصل على شهادتك" },
  registerCta: { en: "Create a free account", ar: "أنشئ حسابًا مجانيًا" },
  registerNote: {
    en: "New here? Create your free account, log in, and your result will still be waiting on this page.",
    ar: "جديد هنا؟ أنشئ حسابك المجاني ثم سجّل الدخول، وستجد نتيجتك بانتظارك في هذه الصفحة.",
  },
  confirmLabel: { en: "Your certificate will be issued to:", ar: "ستصدر شهادتك باسم:" },
  confirmSubmit: { en: "Issue my certificate", ar: "أصدر شهادتي" },
  nameLabel: { en: "Full name, as it should appear on your certificate", ar: "الاسم الكامل كما تريد ظهوره في الشهادة" },
  namePlaceholder: { en: "e.g. Sara Al-Qahtani", ar: "مثال: سارة القحطاني" },
  submitting: { en: "Issuing certificate…", ar: "جارٍ إصدار الشهادة…" },
} as const;

export function AiDataExposureCertificateClaim({
  locale,
  redacted,
  mode,
  signedIn,
  accountFullName,
}: {
  locale: AppLocale;
  redacted: string[];
  mode: SendMode;
  signedIn: boolean;
  accountFullName: string | null;
}) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const t = (b: { en: string; ar: string }) => pick(b, locale);
  const returnPath = `/${locale}/challenge/ai-data-exposure?claim=1`;

  async function issue(name?: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    const result = await issueAiDataExposureCertificate({ redacted, mode, ...(name ? { fullName: name } : {}) });
    setSubmitting(false);
    if (result.status === "error") {
      setError(result.message);
      return;
    }
    if (result.data) {
      trackEvent("certificate_issued", { challenge: "ai-data-exposure", locale });
      try {
        window.localStorage.removeItem("cyberabeer:ai-data-exposure:last");
      } catch {
        // storage unavailable; nothing to clear
      }
      router.push(`/certificate/${result.data.referenceCode}`);
    }
  }

  return (
    <div
      className="rounded-2xl border-2 border-[#d4a52c] bg-surface p-6 text-center shadow-sm"
      data-testid="certificate-claim"
    >
      <div className="mx-auto flex w-fit justify-center">
        <CyberAbeerSeal achievement={locale === "ar" ? "مشارك آمن" : "AI-SAFE SHARER"} size={112} idSuffix="claim" />
      </div>
      <h2 className="mt-3 font-display text-xl font-semibold text-text-primary">{t(copy.heading)}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">{t(copy.body)}</p>

      {!signedIn ? (
        <div className="mx-auto mt-5 flex max-w-md flex-col gap-2">
          <Button asChild>
            <a href={`/${locale}/login?next=${encodeURIComponent(returnPath)}`}>{t(copy.loginCta)}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/${locale}/register`}>{t(copy.registerCta)}</a>
          </Button>
          <p className="text-xs text-text-muted">{t(copy.registerNote)}</p>
        </div>
      ) : accountFullName ? (
        <div className="mx-auto mt-5 max-w-md space-y-3">
          <p className="text-sm text-text-secondary">{t(copy.confirmLabel)}</p>
          <p className="font-display text-lg font-semibold text-text-primary">{accountFullName}</p>
          {error && <p className="text-sm text-danger-600">{error}</p>}
          <Button className="w-full" loading={submitting} onClick={() => void issue()}>
            {submitting ? t(copy.submitting) : t(copy.confirmSubmit)}
          </Button>
        </div>
      ) : (
        <form
          className="mx-auto mt-5 max-w-md space-y-3 text-start"
          onSubmit={(e) => {
            e.preventDefault();
            void issue(fullName);
          }}
        >
          <label htmlFor="ai-cert-name" className="text-sm font-medium text-text-primary">
            {t(copy.nameLabel)}
          </label>
          <Input
            id="ai-cert-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t(copy.namePlaceholder)}
            minLength={2}
            maxLength={120}
            required
          />
          {error && <p className="text-sm text-danger-600">{error}</p>}
          <Button type="submit" className="w-full" loading={submitting} disabled={fullName.trim().length < 2}>
            {submitting ? t(copy.submitting) : t(copy.confirmSubmit)}
          </Button>
        </form>
      )}
    </div>
  );
}
