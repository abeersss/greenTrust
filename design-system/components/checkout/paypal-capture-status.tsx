"use client";

import * as React from "react";
import { Link } from "@/lib/i18n/navigation";
import { Button } from "@/components/ui/button";
import { PAID_OFFERS, isOfferKey } from "@/lib/payments/offers";

type State =
  | { kind: "working" }
  | { kind: "done"; status: "completed" | "pending"; offer: string; reference: string }
  | { kind: "error"; code: string; offer?: string };

const C = {
  working: { en: "Confirming your payment with PayPal…", ar: "جارٍ تأكيد الدفع مع PayPal…" },
  doneTitle: { en: "Payment received. Thank you.", ar: "تم استلام الدفع. شكرًا لك." },
  pendingTitle: { en: "Payment submitted, waiting for PayPal to clear it.", ar: "تم إرسال الدفع، بانتظار اعتماده من PayPal." },
  doneBody: {
    en: "Dr. Abeer's team will email you within one business day to schedule the work. PayPal has also sent you a receipt.",
    ar: "سيراسلك فريق د. عبير خلال يوم عمل واحد لتحديد موعد العمل. كما أرسلت لك PayPal إيصالًا بالدفع.",
  },
  reference: { en: "PayPal reference", ar: "مرجع PayPal" },
  offer: { en: "Offer", ar: "الخدمة" },
  testNote: {
    en: "Test mode: this was a PayPal sandbox payment. No real money moved and nothing was recorded.",
    ar: "وضع الاختبار: هذا دفع تجريبي في بيئة PayPal التجريبية. لم تُنقل أي أموال حقيقية ولم يُسجَّل شيء.",
  },
  errors: {
    invalid: { en: "This payment link is not valid.", ar: "رابط الدفع هذا غير صالح." },
    not_approved: { en: "The payment was not approved on PayPal, so nothing was charged.", ar: "لم تتم الموافقة على الدفع في PayPal، لذلك لم يُخصم أي مبلغ." },
    declined: { en: "PayPal declined the payment method. Please try again with another card or account.", ar: "رفضت PayPal وسيلة الدفع. حاول مجددًا ببطاقة أو حساب آخر." },
    generic: { en: "We could not confirm the payment. If you were charged, email info@cyberabeer.com with your PayPal receipt.", ar: "تعذّر تأكيد الدفع. إذا خُصم المبلغ، راسلنا على info@cyberabeer.com مع إيصال PayPal." },
  },
  back: { en: "Back to the offer", ar: "العودة إلى الخدمة" },
  home: { en: "Back to home", ar: "العودة إلى الرئيسية" },
} as const;

export function PayPalCaptureStatus({
  orderId,
  locale,
  testMode,
}: {
  orderId: string | null;
  locale: "en" | "ar";
  testMode: boolean;
}) {
  const [state, setState] = React.useState<State>(orderId ? { kind: "working" } : { kind: "error", code: "invalid" });
  const started = React.useRef(false);

  React.useEffect(() => {
    if (!orderId || started.current) return;
    started.current = true;
    (async () => {
      try {
        const res = await fetch("/api/checkout/paypal/capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          status?: "completed" | "pending";
          offer?: string;
          reference?: string;
          error?: string;
        } | null;
        if (data?.ok && data.status && data.offer && data.reference) {
          setState({ kind: "done", status: data.status, offer: data.offer, reference: data.reference });
        } else {
          setState({ kind: "error", code: data?.error ?? "generic", offer: data?.offer });
        }
      } catch {
        setState({ kind: "error", code: "generic" });
      }
    })();
  }, [orderId]);

  if (state.kind === "working") {
    return (
      <p role="status" className="text-text-secondary" data-testid="capture-working">
        {C.working[locale]}
      </p>
    );
  }

  if (state.kind === "done") {
    const offer = isOfferKey(state.offer) ? PAID_OFFERS[state.offer] : null;
    return (
      <div role="status" data-testid="capture-done">
        <h2 className="font-display text-2xl font-bold text-text-primary">
          {state.status === "completed" ? C.doneTitle[locale] : C.pendingTitle[locale]}
        </h2>
        <p className="mt-3 text-text-secondary">{C.doneBody[locale]}</p>
        <dl className="mt-5 grid gap-2 text-sm">
          {offer && (
            <div className="flex flex-wrap gap-2">
              <dt className="text-text-secondary">{C.offer[locale]}:</dt>
              <dd className="font-medium text-text-primary">
                {offer.title[locale]} · <span dir="ltr">USD {offer.priceUsd}</span>
              </dd>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <dt className="text-text-secondary">{C.reference[locale]}:</dt>
            <dd className="font-mono text-text-primary" dir="ltr">
              {state.reference}
            </dd>
          </div>
        </dl>
        {testMode && <p className="mt-4 text-sm text-warning-600">{C.testNote[locale]}</p>}
        <Button asChild variant="outline" className="mt-6">
          <Link href="/">{C.home[locale]}</Link>
        </Button>
      </div>
    );
  }

  const code = state.code as keyof typeof C.errors;
  const message = (C.errors[code] ?? C.errors.generic)[locale];
  return (
    <div role="alert" data-testid="capture-error">
      <p className="text-danger-600">{message}</p>
      <Button asChild variant="outline" className="mt-6">
        {state.offer && isOfferKey(state.offer) ? (
          <Link href={`/checkout/${state.offer}`}>{C.back[locale]}</Link>
        ) : (
          <Link href="/">{C.home[locale]}</Link>
        )}
      </Button>
    </div>
  );
}
