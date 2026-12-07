"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import type { OfferKey } from "@/lib/payments/offers";

const C = {
  pay: { en: "Pay with PayPal", ar: "ادفع عبر PayPal" },
  redirecting: { en: "Opening PayPal…", ar: "جارٍ فتح PayPal…" },
  note: {
    en: "You will approve the payment on paypal.com (PayPal account or card), then return here.",
    ar: "ستوافق على الدفع في موقع paypal.com (بحساب PayPal أو بطاقة)، ثم تعود إلى هنا.",
  },
  errors: {
    rate_limited: { en: "Too many attempts. Please wait a minute and try again.", ar: "محاولات كثيرة. يُرجى الانتظار دقيقة ثم المحاولة مجددًا." },
    disabled: { en: "Online payment is not open yet. Please use the contact form below.", ar: "الدفع الإلكتروني غير متاح بعد. يُرجى استخدام نموذج التواصل أدناه." },
    generic: { en: "PayPal could not be reached. Please try again, or use the contact form below.", ar: "تعذّر الوصول إلى PayPal. حاول مجددًا أو استخدم نموذج التواصل أدناه." },
  },
} as const;

export function PayPalCheckoutButton({ offer, locale }: { offer: OfferKey; locale: "en" | "ar" }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/paypal/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offer, locale }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; approveUrl?: string; error?: string } | null;
      if (data?.ok && data.approveUrl && /^https:\/\/www\.(sandbox\.)?paypal\.com\//.test(data.approveUrl)) {
        window.location.assign(data.approveUrl);
        return;
      }
      const key = data?.error === "rate_limited" || data?.error === "disabled" ? data.error : "generic";
      setError(C.errors[key][locale]);
    } catch {
      setError(C.errors.generic[locale]);
    }
    setBusy(false);
  }

  return (
    <div>
      <Button size="lg" className="w-full tablet:w-auto" onClick={start} loading={busy} data-testid="paypal-pay">
        {busy ? C.redirecting[locale] : C.pay[locale]}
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
