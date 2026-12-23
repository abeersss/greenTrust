import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FlaskConical, Languages, Award, Info } from "lucide-react";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PayPalSubscribeButton, type SubscribeOption } from "@/components/checkout/paypal-subscribe-button";
import { Link } from "@/lib/i18n/navigation";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { getCheckoutStatus } from "@/lib/payments/paypal";
import { getPayPalPlanId, SUBSCRIPTION_PLAN_KEYS, SUBSCRIPTION_PLANS } from "@/lib/payments/subscriptions";
import { getLabsPremiumAccess } from "@/lib/labs/premium";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Labs Premium subscription page (2026-12-19, John, backlog task 11).
 * $9 / month or $79 / year (CEO-adopted prices). The subscribe button
 * only appears when PayPal checkout is on AND PAYPAL_PLAN_ID_MONTHLY /
 * PAYPAL_PLAN_ID_ANNUAL are set (lib/payments/subscriptions.ts);
 * otherwise the page says "Opening soon". Login required: the
 * subscription is tied to the account. noindex, not in the menu.
 *
 * DRAFT WORDING for "What you get": needs Dr. Abeer's approval before
 * subscriptions are switched on (backlog waiting item 19).
 */
const C = {
  kicker: { en: "Labs Premium", ar: "المختبرات المميزة" },
  title: { en: "Practise more. Keep the labs free for everyone.", ar: "تدرّب أكثر، وساعد في إبقاء المختبرات مجانية للجميع." },
  intro: {
    en: "Every Decision Lab, challenge and article stays free. Labs Premium is for individuals who want more practice and want to support bilingual, hands-on security training.",
    ar: "تبقى جميع مختبرات القرار والتحديات والمقالات مجانية. المختبرات المميزة للأفراد الذين يريدون تدريبًا أكثر ويرغبون في دعم تدريب أمني عملي باللغتين.",
  },
  getHeading: { en: "What you get", ar: "ما الذي تحصل عليه" },
  get: [
    {
      icon: FlaskConical,
      en: "Early access to new Decision Labs before they open to everyone.",
      ar: "وصول مبكر إلى مختبرات القرار الجديدة قبل إتاحتها للجميع.",
    },
    {
      icon: Award,
      en: "Premium practice packs as they are released, with your XP and badges kept on your account.",
      ar: "حزم تدريب مميزة فور إصدارها، مع حفظ نقاط الخبرة والأوسمة في حسابك.",
    },
    {
      icon: Languages,
      en: "Everything in Arabic and English, written by Dr. Abeer Alshammari (CISSP, CISM).",
      ar: "كل المحتوى بالعربية والإنجليزية، من إعداد د. عبير الشمري (CISSP وCISM).",
    },
  ],
  payHeading: { en: "Subscribe", ar: "اشترك" },
  monthHint: { en: "Cancel any time", ar: "يمكنك الإلغاء في أي وقت" },
  yearHint: { en: "About 27% less than monthly", ar: "أقل بنحو 27% من الاشتراك الشهري" },
  kwd: {
    en: "About KWD 2.800 a month or KWD 24.500 a year, for reference. PayPal charges in US dollars.",
    ar: "نحو 2.800 د.ك شهريًا أو 24.500 د.ك سنويًا للاستئناس. تُحصّل PayPal المبلغ بالدولار الأمريكي.",
  },
  testMode: {
    en: "Test mode (PayPal sandbox): use a PayPal sandbox test account. No real money moves and no access is recorded.",
    ar: "وضع الاختبار (بيئة PayPal التجريبية): استخدم حساب اختبار من PayPal. لا تُنقل أي أموال حقيقية ولا يُسجَّل أي وصول.",
  },
  loginNeeded: {
    en: "Log in or create a free account first. Your subscription is linked to that account.",
    ar: "سجّل الدخول أو أنشئ حسابًا مجانيًا أولًا. يرتبط اشتراكك بهذا الحساب.",
  },
  login: { en: "Log in to subscribe", ar: "سجّل الدخول للاشتراك" },
  register: { en: "Create a free account", ar: "أنشئ حسابًا مجانيًا" },
  closed: {
    en: "Labs Premium opens soon. The free labs are open now.",
    ar: "تُتاح المختبرات المميزة قريبًا. المختبرات المجانية متاحة الآن.",
  },
  freeLabs: { en: "Play the free labs", ar: "جرّب المختبرات المجانية" },
  notify: { en: "Tell me when it opens", ar: "أخبرني عند الإتاحة" },
  canceled: {
    en: "You left PayPal before subscribing. Nothing was charged.",
    ar: "غادرت PayPal قبل إتمام الاشتراك. لم يُخصم أي مبلغ.",
  },
  terms: {
    en: "Renews automatically each month or year until you cancel in your PayPal account. After cancelling, access stays until the end of the period you paid for.",
    ar: "يتجدد الاشتراك تلقائيًا كل شهر أو سنة حتى تلغيه من حسابك في PayPal. بعد الإلغاء يبقى الوصول متاحًا حتى نهاية الفترة المدفوعة.",
  },
  teams: {
    en: "Buying for a team of 10 or more? Labs Team is $60 per user per year.",
    ar: "تشتري لفريق من 10 أشخاص أو أكثر؟ مختبرات الفريق بسعر 60 دولارًا لكل مستخدم سنويًا.",
  },
  teamsCta: { en: "Ask about Labs Team", ar: "استفسر عن مختبرات الفريق" },
  already: {
    en: "You already have Labs Premium on this account. Premium labs are open to you.",
    ar: "لديك اشتراك المختبرات المميزة على هذا الحساب. المختبرات المميزة متاحة لك.",
  },
  account: { en: "Go to my account", ar: "اذهب إلى حسابي" },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "checkout/labs-premium",
    title: `${C.kicker[locale]} | CyberAbeer`,
    description: C.intro[locale],
    noIndex: true,
  });
}

export default async function LabsPremiumPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ canceled?: string }>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const sp = await searchParams;
  const canceled = sp?.canceled === "1";
  const tNav = await getTranslations({ locale, namespace: "nav" });

  const checkout = getCheckoutStatus();
  const openPlans = checkout.enabled ? SUBSCRIPTION_PLAN_KEYS.filter((k) => getPayPalPlanId(k) !== null) : [];
  const open = openPlans.length > 0;

  let signedIn = false;
  // A current subscriber sees "You already have Labs Premium" instead of
  // a second subscribe button (task 27). Founder access does not count,
  // so Dr. Abeer can still test the subscribe flow in sandbox.
  let alreadyPremium = false;
  if (open) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      signedIn = Boolean(user);
      if (user) {
        const access = await getLabsPremiumAccess(user.id);
        alreadyPremium = access.active && access.via !== "founder";
      }
    } catch {
      signedIn = false;
    }
  }

  const options: SubscribeOption[] = openPlans.map((k) => {
    const p = SUBSCRIPTION_PLANS[k];
    return {
      key: k,
      label: p.name[l],
      price: `$${Number(p.priceUsd).toLocaleString("en-US")}`,
      per: p.per[l],
      hint: (p.interval === "month" ? C.monthHint : C.yearHint)[l],
    };
  });
  const returnPath = `/${l}/checkout/labs-premium`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 tablet:px-6" data-testid="labs-premium-page">
      <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: C.kicker[l] }]} />

      <header className="mt-6">
        <Badge variant="primary">{C.kicker[l]}</Badge>
        <h1 className="mt-3 font-display text-3xl font-bold text-text-primary tablet:text-4xl">{C.title[l]}</h1>
        <p className="mt-4 text-text-secondary">{C.intro[l]}</p>
      </header>

      {canceled && (
        <p role="status" className="mt-6 rounded-lg border border-border bg-surface-raised p-4 text-sm text-text-primary">
          {C.canceled[l]}
        </p>
      )}

      <section aria-labelledby="get-heading" className="mt-8 rounded-lg border border-border bg-surface p-6">
        <h2 id="get-heading" className="font-semibold text-text-primary">
          {C.getHeading[l]}
        </h2>
        <ul className="mt-4 grid gap-3">
          {C.get.map(({ icon: Icon, ...t }) => (
            <li key={t.en} className="flex gap-3 text-sm text-text-secondary">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <span>{t[l]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pay-heading" className="mt-8 rounded-lg border border-border-strong bg-surface-raised p-6">
        <h2 id="pay-heading" className="font-display text-xl font-semibold text-text-primary">
          {C.payHeading[l]}
        </h2>
        <p className="mt-2 text-sm text-text-primary">
          <span className="font-display text-2xl font-bold" dir="ltr">
            $9
          </span>{" "}
          {SUBSCRIPTION_PLANS.labs_premium_monthly.per[l]} ·{" "}
          <span className="font-display text-2xl font-bold" dir="ltr">
            $79
          </span>{" "}
          {SUBSCRIPTION_PLANS.labs_premium_annual.per[l]}
        </p>
        <p className="mt-1 text-xs text-text-secondary">{C.kwd[l]}</p>

        <div className="mt-5">
          {!open ? (
            <div data-testid="subscriptions-closed">
              <p className="text-sm text-text-primary">{C.closed[l]}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/labs">{C.freeLabs[l]}</Link>
                </Button>
                <Button asChild variant="outline" className="whitespace-normal text-center">
                  <Link href={{ pathname: "/contact", query: { topic: "Labs Premium" } }} data-testid="notify-cta">
                    {C.notify[l]}
                  </Link>
                </Button>
              </div>
            </div>
          ) : !signedIn ? (
            <div data-testid="subscriptions-login">
              {checkout.mode === "sandbox" && (
                <p className="mb-4 rounded-md border border-warning-600/40 bg-warning-50 p-3 text-sm text-warning-600" data-testid="sandbox-note">
                  {C.testMode[l]}
                </p>
              )}
              <p className="text-sm text-text-primary">{C.loginNeeded[l]}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild>
                  <a href={`/${l}/login?next=${encodeURIComponent(returnPath)}`} data-testid="login-cta">
                    {C.login[l]}
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/register">{C.register[l]}</Link>
                </Button>
              </div>
            </div>
          ) : alreadyPremium ? (
            <div data-testid="subscriptions-already">
              <p className="text-sm text-text-primary">{C.already[l]}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/account">{C.account[l]}</Link>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {checkout.mode === "sandbox" && (
                <p className="mb-4 rounded-md border border-warning-600/40 bg-warning-50 p-3 text-sm text-warning-600" data-testid="sandbox-note">
                  {C.testMode[l]}
                </p>
              )}
              <PayPalSubscribeButton options={options} locale={l} />
            </>
          )}
        </div>
        <p className="mt-4 flex gap-2 text-xs text-text-secondary">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          {C.terms[l]}
        </p>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-surface p-6">
        <p className="text-sm text-text-secondary">{C.teams[l]}</p>
        <Button asChild variant="outline" className="mt-4 whitespace-normal text-center">
          <Link href={{ pathname: "/contact", query: { topic: "Labs Team" } }}>{C.teamsCta[l]}</Link>
        </Button>
      </section>
    </div>
  );
}
