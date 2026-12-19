import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PayPalSubscriptionStatus } from "@/components/checkout/paypal-subscription-status";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { getCheckoutStatus } from "@/lib/payments/paypal";

export const dynamic = "force-dynamic";

/**
 * PayPal sends a new Labs Premium subscriber back here with
 * ?subscription_id=I-... . The page asks /api/checkout/paypal/subscription
 * to re-read it from PayPal and tie it to the signed-in account.
 */
const C = {
  title: { en: "Your subscription", ar: "اشتراكك" },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "checkout/subscription-complete",
    title: `${C.title[locale]} | CyberAbeer`,
    description: C.title[locale],
    noIndex: true,
  });
}

export default async function SubscriptionCompletePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ subscription_id?: string | string[] }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const sp = await searchParams;
  const raw = Array.isArray(sp?.subscription_id) ? sp.subscription_id[0] : sp?.subscription_id;
  const subscriptionId = raw && /^I-[A-Z0-9]{8,30}$/.test(raw) ? raw : null;
  const status = getCheckoutStatus();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 tablet:px-6">
      <h1 className="sr-only">{C.title[l]}</h1>
      <div className="rounded-lg border border-border bg-surface p-6 tablet:p-8">
        <PayPalSubscriptionStatus subscriptionId={subscriptionId} locale={l} testMode={status.mode === "sandbox"} />
      </div>
    </div>
  );
}
