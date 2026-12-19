"use client";

import * as React from "react";
import { Link } from "@/lib/i18n/navigation";
import { Button } from "@/components/ui/button";
import { SUBSCRIPTION_PLANS, isSubscriptionPlanKey } from "@/lib/payments/subscriptions";

type State =
  | { kind: "working" }
  | { kind: "done"; status: "active" | "pending" | "inactive"; plan: string; reference: string }
  | { kind: "error"; code: string };

const C = {
  working: { en: "Confirming your subscription with PayPal…", ar: "جارٍ تأكيد اشتراكك مع PayPal…" },
  activeTitle: { en: "Welcome to Labs Premium. Thank you.", ar: "مرحبًا بك في المختبرات المميزة. شكرًا لك." },
  pendingTitle: { en: "Subscription received, waiting for PayPal to activate it.", ar: "تم استلام الاشتراك، بانتظار تفعيله من PayPal." },
  inactiveTitle: { en: "This subscription is no longer active.", ar: "هذا الاشتراك لم يعد فعّالًا." },
  activeBody: {
    en: "Your subscription is linked to the account you are logged in with. PayPal has sent you a receipt; you can cancel any time in your PayPal account.",
    ar: "اشتراكك مرتبط بالحساب الذي سجّلت الدخول به. أرسلت لك PayPal إيصالًا، ويمكنك الإلغاء في أي وقت من حسابك في PayPal.",
  },
  pendingBody: {
    en: "This usually takes a minute. Your access starts as soon as PayPal confirms the first payment.",
    ar: "يستغرق ذلك عادة دقيقة واحدة. يبدأ وصولك فور تأكيد PayPal للدفعة الأولى.",
  },
  plan: { en: "Plan", ar: "الخطة" },
  reference: { en: "PayPal subscription", ar: "اشتراك PayPal" },
  testNote: {
    en: "Test mode: this was a PayPal sandbox subscription. No real money moved and nothing was recorded.",
    ar: "وضع الاختبار: هذا اشتراك تجريبي في بيئة PayPal التجريبية. لم تُنقل أي أموال حقيقية ولم يُسجَّل شيء.",
  },
  errors: {
    invalid: { en: "This subscription link is not valid.", ar: "رابط الاشتراك هذا غير صالح." },
    login: { en: "Please log in with the account you subscribed with, then open this page again.", ar: "يُرجى تسجيل الدخول بالحساب الذي اشتركت به، ثم فتح هذه الصفحة مجددًا." },
    mismatch: { en: "This subscription belongs to a different account.", ar: "هذا الاشتراك يخص حسابًا آخر." },
    rate_limited: { en: "Too many checks in a short time. Please wait a minute and reload this page.", ar: "محاولات كثيرة خلال وقت قصير. يُرجى الانتظار دقيقة ثم إعادة تحميل الصفحة." },
    not_found: { en: "PayPal does not know this subscription.", ar: "لا تعرف PayPal هذا الاشتراك." },
    generic: { en: "We could not confirm the subscription. If you were charged, email info@cyberabeer.com with your PayPal receipt.", ar: "تعذّر تأكيد الاشتراك. إذا خُصم المبلغ، راسلنا على info@cyberabeer.com مع إيصال PayPal." },
  },
  back: { en: "Back to Labs Premium", ar: "العودة إلى المختبرات المميزة" },
  labs: { en: "Go to the labs", ar: "انتقل إلى المختبرات" },
} as const;

export function PayPalSubscriptionStatus({
  subscriptionId,
  locale,
  testMode,
}: {
  subscriptionId: string | null;
  locale: "en" | "ar";
  testMode: boolean;
}) {
  const [state, setState] = React.useState<State>(
    subscriptionId ? { kind: "working" } : { kind: "error", code: "invalid" }
  );
  const started = React.useRef(false);

  React.useEffect(() => {
    if (!subscriptionId || started.current) return;
    started.current = true;
    (async () => {
      try {
        const res = await fetch("/api/checkout/paypal/subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscriptionId }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          status?: "active" | "pending" | "inactive";
          plan?: string;
          reference?: string;
          error?: string;
        } | null;
        if (data?.ok && data.status && data.plan && data.reference) {
          setState({ kind: "done", status: data.status, plan: data.plan, reference: data.reference });
        } else {
          setState({ kind: "error", code: data?.error ?? "generic" });
        }
      } catch {
        setState({ kind: "error", code: "generic" });
      }
    })();
  }, [subscriptionId]);

  if (state.kind === "working") {
    return (
      <p role="status" className="text-text-secondary" data-testid="subscription-working">
        {C.working[locale]}
      </p>
    );
  }

  if (state.kind === "done") {
    const plan = isSubscriptionPlanKey(state.plan) ? SUBSCRIPTION_PLANS[state.plan] : null;
    const title =
      state.status === "active" ? C.activeTitle : state.status === "pending" ? C.pendingTitle : C.inactiveTitle;
    return (
      <div role="status" data-testid="subscription-done" data-status={state.status}>
        <h2 className="font-display text-2xl font-bold text-text-primary">{title[locale]}</h2>
        {state.status !== "inactive" && (
          <p className="mt-3 text-text-secondary">
            {(state.status === "active" ? C.activeBody : C.pendingBody)[locale]}
          </p>
        )}
        <dl className="mt-5 grid gap-2 text-sm">
          {plan && (
            <div className="flex flex-wrap gap-2">
              <dt className="text-text-secondary">{C.plan[locale]}:</dt>
              <dd className="font-medium text-text-primary">
                {plan.name[locale]} · <span dir="ltr">USD {plan.priceUsd}</span> {plan.per[locale]}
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
          <Link href="/labs">{C.labs[locale]}</Link>
        </Button>
      </div>
    );
  }

  const code = state.code as keyof typeof C.errors;
  const message = (C.errors[code] ?? C.errors.generic)[locale];
  return (
    <div role="alert" data-testid="subscription-error">
      <p className="text-danger-600">{message}</p>
      <Button asChild variant="outline" className="mt-6">
        <Link href="/checkout/labs-premium">{C.back[locale]}</Link>
      </Button>
    </div>
  );
}
