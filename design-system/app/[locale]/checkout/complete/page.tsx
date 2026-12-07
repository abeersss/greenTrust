import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PayPalCaptureStatus } from "@/components/checkout/paypal-capture-status";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { getCheckoutStatus } from "@/lib/payments/paypal";

export const dynamic = "force-dynamic";

/**
 * PayPal sends the buyer back here with ?token=<PayPal order id>.
 * The page asks /api/checkout/paypal/capture to verify and capture it.
 */
const C = {
  title: { en: "Your payment", ar: "عملية الدفع" },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "checkout/complete",
    title: `${C.title[locale]} | CyberAbeer`,
    description: C.title[locale],
    noIndex: true,
  });
}

export default async function CheckoutCompletePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const sp = await searchParams;
  const raw = Array.isArray(sp?.token) ? sp.token[0] : sp?.token;
  const orderId = raw && /^[A-Z0-9]{10,30}$/.test(raw) ? raw : null;
  const status = getCheckoutStatus();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 tablet:px-6">
      <h1 className="sr-only">{C.title[l]}</h1>
      <div className="rounded-lg border border-border bg-surface p-6 tablet:p-8">
        <PayPalCaptureStatus orderId={orderId} locale={l} testMode={status.mode === "sandbox"} />
      </div>
    </div>
  );
}
