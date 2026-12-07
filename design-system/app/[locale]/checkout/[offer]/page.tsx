import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ShieldCheck, Users, PackageCheck, Clock, Info } from "lucide-react";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PayPalCheckoutButton } from "@/components/checkout/paypal-checkout-button";
import { Link } from "@/lib/i18n/navigation";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { isOfferKey, PAID_OFFERS } from "@/lib/payments/offers";
import { getCheckoutStatus } from "@/lib/payments/paypal";

export const dynamic = "force-dynamic";

/**
 * Checkout page for one fixed-price offer (2026-12-07, John, backlog
 * task 2). Prices are the CEO-adopted list prices. The PayPal button
 * only appears when PAYPAL_ENV / PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET
 * are set (see lib/payments/paypal.ts); otherwise visitors are sent to
 * the contact form. Not indexed and not linked from the menu until
 * Dr. Abeer decides to open online payment.
 */
const C = {
  kicker: { en: "Book and pay online", ar: "احجز وادفع إلكترونيًا" },
  who: { en: "Who it is for", ar: "لمن هذه الخدمة" },
  inputs: { en: "What you bring", ar: "ما الذي تقدّمونه" },
  deliverables: { en: "What you get", ar: "ما الذي تحصلون عليه" },
  turnaround: { en: "Timing", ar: "المدة" },
  price: { en: "Price", ar: "السعر" },
  kwd: { en: "About KWD {kwd}, for reference. PayPal charges in US dollars.", ar: "نحو {kwd} دينار كويتي للاستئناس. تُحصّل PayPal المبلغ بالدولار الأمريكي." },
  payHeading: { en: "Pay now", ar: "ادفع الآن" },
  afterPay: {
    en: "After payment, Dr. Abeer's team emails you within one business day to schedule the work.",
    ar: "بعد الدفع، يراسلك فريق د. عبير خلال يوم عمل واحد لتحديد موعد العمل.",
  },
  testMode: {
    en: "Test mode (PayPal sandbox): use a PayPal sandbox test account. No real money moves.",
    ar: "وضع الاختبار (بيئة PayPal التجريبية): استخدم حساب اختبار من PayPal. لا تُنقل أي أموال حقيقية.",
  },
  closed: {
    en: "Online payment opens soon. Until then, request this offer through the contact form and we will send you a PayPal invoice.",
    ar: "يُفتح الدفع الإلكتروني قريبًا. حتى ذلك الحين، اطلب هذه الخدمة عبر نموذج التواصل وسنرسل لك فاتورة PayPal.",
  },
  canceled: {
    en: "You left PayPal before paying. Nothing was charged.",
    ar: "غادرت PayPal قبل إتمام الدفع. لم يُخصم أي مبلغ.",
  },
  invoiceHeading: { en: "Prefer an invoice or a bank transfer?", ar: "تفضّل فاتورة أو تحويلًا بنكيًا؟" },
  invoiceBody: {
    en: "Ask through the contact form. Founding-client offer: 20% off for the first 5 clients who sign by 31 March 2027 and agree to a short case study or testimonial.",
    ar: "اطلب ذلك عبر نموذج التواصل. عرض العملاء المؤسسين: خصم 20% لأول 5 عملاء يتعاقدون قبل 31 مارس 2027 ويوافقون على دراسة حالة قصيرة أو شهادة.",
  },
  contact: { en: "Contact us about this offer", ar: "تواصل معنا بشأن هذه الخدمة" },
  terms: {
    en: "Payment is due before the work starts. If we cannot deliver within the stated timing, you can choose a new date or a full refund.",
    ar: "يُستحق الدفع قبل بدء العمل. إذا تعذّر علينا التنفيذ ضمن المدة المذكورة، يمكنك اختيار موعد جديد أو استرداد المبلغ كاملًا.",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; offer: string }>;
}): Promise<Metadata> {
  const { locale, offer } = await params;
  if (!isAppLocale(locale) || !isOfferKey(offer)) notFound();
  const o = PAID_OFFERS[offer];
  return buildMetadata({
    locale,
    path: `checkout/${offer}`,
    title: `${o.title[locale]} | CyberAbeer`,
    description: o.who[locale],
    noIndex: true,
  });
}

export default async function CheckoutOfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; offer: string }>;
  searchParams: Promise<{ canceled?: string }>;
}) {
  const { locale, offer: offerKey } = await params;
  if (!isAppLocale(locale) || !isOfferKey(offerKey)) notFound();
  const l = locale as AppLocale;
  const offer = PAID_OFFERS[offerKey];
  const sp = await searchParams;
  const canceled = sp?.canceled === "1";
  const status = getCheckoutStatus();
  const tNav = await getTranslations({ locale, namespace: "nav" });

  const sections = [
    { icon: Users, h: C.who, b: offer.who },
    { icon: ShieldCheck, h: C.inputs, b: offer.inputs },
    { icon: PackageCheck, h: C.deliverables, b: offer.deliverables },
    { icon: Clock, h: C.turnaround, b: offer.turnaround },
  ];
  const usd = Number(offer.priceUsd).toLocaleString("en-US");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 tablet:px-6" data-testid="checkout-page">
      <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: offer.title[l] }]} />

      <header className="mt-6">
        <Badge variant="primary">{C.kicker[l]}</Badge>
        <h1 className="mt-3 font-display text-3xl font-bold text-text-primary tablet:text-4xl">{offer.title[l]}</h1>
      </header>

      {canceled && (
        <p role="status" className="mt-6 rounded-lg border border-border bg-surface-raised p-4 text-sm text-text-primary">
          {C.canceled[l]}
        </p>
      )}

      <div className="mt-8 grid gap-4 tablet:grid-cols-2">
        {sections.map(({ icon: Icon, h, b }) => (
          <section key={h.en} className="rounded-lg border border-border bg-surface p-5">
            <h2 className="flex items-center gap-2 font-semibold text-text-primary">
              <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              {h[l]}
            </h2>
            <p className="mt-2 text-sm text-text-secondary">{b[l]}</p>
          </section>
        ))}
      </div>

      <section aria-labelledby="pay-heading" className="mt-8 rounded-lg border border-border-strong bg-surface-raised p-6">
        <h2 id="pay-heading" className="font-display text-xl font-semibold text-text-primary">
          {C.payHeading[l]}
        </h2>
        <p className="mt-3">
          <span className="text-sm text-text-secondary">{C.price[l]}: </span>
          <span className="font-display text-3xl font-bold text-text-primary" dir="ltr" data-testid="offer-price">
            ${usd}
          </span>
        </p>
        <p className="mt-1 text-xs text-text-secondary">{C.kwd[l].replace("{kwd}", offer.priceKwd)}</p>

        <div className="mt-5">
          {status.enabled ? (
            <>
              {status.mode === "sandbox" && (
                <p className="mb-4 rounded-md border border-warning-600/40 bg-warning-50 p-3 text-sm text-warning-600" data-testid="sandbox-note">
                  {C.testMode[l]}
                </p>
              )}
              <PayPalCheckoutButton offer={offer.key} locale={l} />
              <p className="mt-4 text-sm text-text-secondary">{C.afterPay[l]}</p>
            </>
          ) : (
            <p className="text-sm text-text-primary" data-testid="checkout-closed">
              {C.closed[l]}
            </p>
          )}
        </div>
        <p className="mt-4 flex gap-2 text-xs text-text-secondary">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          {C.terms[l]}
        </p>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-surface p-6">
        <h2 className="font-semibold text-text-primary">{C.invoiceHeading[l]}</h2>
        <p className="mt-2 text-sm text-text-secondary">{C.invoiceBody[l]}</p>
        <Button asChild variant="outline" className="mt-4 whitespace-normal text-center">
          <Link href={{ pathname: "/contact", query: { topic: offer.contactTopic } }} data-testid="contact-cta">
            {C.contact[l]}
          </Link>
        </Button>
      </section>
    </div>
  );
}
