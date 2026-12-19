"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import type { SubscriptionPlanKey } from "@/lib/payments/subscriptions";

const C = {
  choose: { en: "Choose how you pay", ar: "اختر طريقة الدفع" },
  subscribe: { en: "Subscribe with PayPal", ar: "اشترك عبر PayPal" },
  redirecting: { en: "Opening PayPal…", ar: "جارٍ فتح PayPal…" },
  note: {
    en: "You will approve the subscription on paypal.com, then return here. You can cancel any time in your PayPal account; access stays until the paid period ends.",
    ar: "ستوافق على الاشتراك في موقع paypal.com ثم تعود إلى هنا. يمكنك الإلغاء في أي وقت من حسابك في PayPal، ويبقى الوصول متاحًا حتى نهاية الفترة المدفوعة.",
  },
  errors: {
    rate_limited: { en: "Too many attempts. Please wait a minute and try again.", ar: "محاولات كثيرة. يُرجى الانتظار دقيقة ثم المحاولة مجددًا." },
    disabled: { en: "Subscriptions are not open yet.", ar: "الاشتراكات غير متاحة بعد." },
    login: { en: "Please log in first, then try again.", ar: "يُرجى تسجيل الدخول أولًا ثم المحاولة مجددًا." },
    generic: { en: "PayPal could not be reached. Please try again in a moment.", ar: "تعذّر الوصول إلى PayPal. حاول مجددًا بعد قليل." },
  },
} as const;

export interface SubscribeOption {
  key: SubscriptionPlanKey;
  label: string;
  price: string;
  per: string;
  hint?: string;
}

export function PayPalSubscribeButton({ options, locale }: { options: SubscribeOption[]; locale: "en" | "ar" }) {
  const [plan, setPlan] = React.useState<SubscriptionPlanKey>(options[0]?.key ?? "labs_premium_monthly");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/paypal/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, locale }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; approveUrl?: string; error?: string } | null;
      if (data?.ok && data.approveUrl && /^https:\/\/www\.(sandbox\.)?paypal\.com\//.test(data.approveUrl)) {
        window.location.assign(data.approveUrl);
        return;
      }
      const key =
        data?.error === "rate_limited" || data?.error === "disabled" || data?.error === "login" ? data.error : "generic";
      setError(C.errors[key][locale]);
    } catch {
      setError(C.errors.generic[locale]);
    }
    setBusy(false);
  }

  return (
    <div>
      <fieldset>
        <legend className="text-sm font-medium text-text-primary">{C.choose[locale]}</legend>
        <div className="mt-3 grid gap-3 tablet:grid-cols-2">
          {options.map((o) => (
            <label
              key={o.key}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface p-4 has-[:checked]:border-primary has-[:checked]:ring-1 has-[:checked]:ring-primary"
              data-testid={`plan-${o.key}`}
            >
              <input
                type="radio"
                name="labs-premium-plan"
                value={o.key}
                checked={plan === o.key}
                onChange={() => setPlan(o.key)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-primary)]"
              />
              <span className="min-w-0">
                <span className="block font-semibold text-text-primary">{o.label}</span>
                <span className="block">
                  <span className="font-display text-2xl font-bold text-text-primary" dir="ltr">
                    {o.price}
                  </span>
                  <span className="ms-1 text-sm text-text-secondary">{o.per}</span>
                </span>
                {o.hint && <span className="mt-1 block text-xs text-text-secondary">{o.hint}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button size="lg" className="mt-5 w-full tablet:w-auto" onClick={start} loading={busy} data-testid="paypal-subscribe">
        {busy ? C.redirecting[locale] : C.subscribe[locale]}
      </Button>
      <p className="mt-2 text-xs text-text-secondary">{C.note[locale]}</p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
