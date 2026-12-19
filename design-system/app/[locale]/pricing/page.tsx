import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Check, Gift, Info, Tag } from "lucide-react";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { PAID_OFFERS, PAID_OFFER_KEYS, type Bilingual, type OfferKey } from "@/lib/payments/offers";
import { getCheckoutStatus } from "@/lib/payments/paypal";
import { getPayPalPlanId, SUBSCRIPTION_PLAN_KEYS } from "@/lib/payments/subscriptions";

/**
 * Plans and prices (2026-12-08, John, backlog task 3).
 *
 * Shows the CEO-adopted list prices (Daniel's market study, adopted
 * 5 Dec 2026; KWD at 1 USD = 0.3095 KWD, Wise, 5 Dec 2026) as the plan
 * ladder Free -> Starter -> Team -> Professional -> Enterprise, links
 * the four fixed-price offers to their /checkout pages and everything
 * else to the contact form. The four fixed prices are read from
 * lib/payments/offers.ts so this page and the checkout can never
 * disagree.
 *
 * noindex and not in the menu, like /checkout, until Dr. Abeer decides
 * to publish prices. Labs Premium / Labs Team are shown as "opening
 * soon": Labs Premium links to /checkout/labs-premium (task 11) and its
 * badge disappears once PayPal subscriptions are switched on.
 */

type Item = {
  name: Bilingual;
  usd: string;
  /** Billing unit shown after the USD amount, e.g. "/ month". */
  per?: Bilingual;
  kwd: string;
  note?: Bilingual;
  /** Fixed-price offer with an online checkout page. */
  offer?: OfferKey;
  /** Page of its own (e.g. the Labs Premium subscription page). */
  href?: string;
  /** Otherwise: contact-form topic. */
  topic?: string;
  /** "Opening soon" badge. For items with href it shows only while that page's payment is off. */
  soon?: boolean;
};

type Tier = {
  id: string;
  name: Bilingual;
  tagline: Bilingual;
  items: Item[];
  highlight?: boolean;
  freeLink?: boolean;
};

const C = {
  kicker: { en: "Plans and prices", ar: "الخطط والأسعار" },
  title: { en: "Start free. Pay only when your team needs more.", ar: "ابدأ مجانًا، وادفع فقط عندما يحتاج فريقك إلى المزيد." },
  intro: {
    en: "Decision Labs, articles and self-checks stay free for everyone. Teams and organizations can book fixed-price work with Dr. Abeer Alshammari (CISSP, CISM) in English or Arabic. Prices are in US dollars; Kuwaiti dinar amounts are for reference.",
    ar: "تبقى مختبرات القرار والمقالات وأدوات التقييم الذاتي مجانية للجميع. ويمكن للفرق والمؤسسات حجز أعمال بسعر ثابت مع د. عبير الشمري (CISSP وCISM) بالعربية أو الإنجليزية. الأسعار بالدولار الأمريكي، ومبالغ الدينار الكويتي للاستئناس.",
  },
  ladderHeading: { en: "The plan ladder", ar: "سُلّم الخطط" },
  free: { en: "Free", ar: "مجاني" },
  soon: { en: "Opening soon", ar: "يُتاح قريبًا" },
  popular: { en: "Most booked first step", ar: "الخطوة الأولى الأكثر طلبًا" },
  details: { en: "Details and online payment", ar: "التفاصيل والدفع الإلكتروني" },
  ask: { en: "Ask about this", ar: "استفسر عن هذا" },
  freeCta: { en: "Try the free labs", ar: "جرّب المختبرات المجانية" },
  kwdPrefix: { en: "about KWD", ar: "نحو" },
  kwdSuffix: { en: "", ar: "د.ك" },
  offersHeading: { en: "Fixed-price offers you can book online", ar: "عروض بسعر ثابت يمكن حجزها إلكترونيًا" },
  offersBody: {
    en: "Each page lists who it is for, what you bring, what you get and the timing. Prefer an invoice or a bank transfer? Use the contact form.",
    ar: "توضّح كل صفحة لمن الخدمة، وما تقدّمونه، وما تحصلون عليه، والمدة. تفضّل فاتورة أو تحويلًا بنكيًا؟ استخدم نموذج التواصل.",
  },
  invoice: { en: "Request an invoice", ar: "اطلب فاتورة" },
  foundingHeading: { en: "Founding-client offer", ar: "عرض العملاء المؤسسين" },
  foundingBody: {
    en: "20% off for the first 5 clients who sign by 31 March 2027 and agree to a short case study or testimonial. Ask for it through the contact form and we apply it to your invoice.",
    ar: "خصم 20% لأول 5 عملاء يتعاقدون قبل 31 مارس 2027 ويوافقون على دراسة حالة قصيرة أو شهادة. اطلبه عبر نموذج التواصل وسنطبّقه على فاتورتك.",
  },
  foundingCta: { en: "Claim a founding-client place", ar: "احجز مكانًا كعميل مؤسس" },
  termsHeading: { en: "How payment works", ar: "كيف يتم الدفع" },
  terms: [
    {
      en: "Payment is due before the work starts. If we cannot deliver within the stated timing, you can choose a new date or a full refund.",
      ar: "يُستحق الدفع قبل بدء العمل. إذا تعذّر علينا التنفيذ ضمن المدة المذكورة، يمكنك اختيار موعد جديد أو استرداد المبلغ كاملًا.",
    },
    {
      en: "Online payments go through PayPal in US dollars. After payment, Dr. Abeer's team emails you within one business day to schedule the work.",
      ar: "تتم المدفوعات الإلكترونية عبر PayPal بالدولار الأمريكي. بعد الدفع، يراسلك فريق د. عبير خلال يوم عمل واحد لتحديد موعد العمل.",
    },
    {
      en: "Annual plans and larger engagements are invoiced. Clients in Kuwait can ask for a KWD invoice payable by local bank transfer.",
      ar: "تُصدر فواتير للخطط السنوية والأعمال الأكبر. ويمكن للعملاء في الكويت طلب فاتورة بالدينار الكويتي تُسدَّد بتحويل بنكي محلي.",
    },
  ] as Bilingual[],
  contactCta: { en: "Talk to us", ar: "تواصل معنا" },
} as const;

function fromOffer(key: OfferKey, note?: Bilingual): Item {
  const o = PAID_OFFERS[key];
  return { name: o.title, usd: `$${Number(o.priceUsd).toLocaleString("en-US")}`, kwd: o.priceKwd, offer: key, note };
}

const TIERS: Tier[] = [
  {
    id: "free",
    name: { en: "Free", ar: "المجاني" },
    tagline: { en: "For everyone who wants to learn", ar: "لكل من يريد أن يتعلّم" },
    freeLink: true,
    items: [
      { name: { en: "Decision Labs and challenges", ar: "مختبرات القرار والتحديات" }, usd: "$0", kwd: "0" },
      { name: { en: "Insights and Cyber Intelligence articles", ar: "مقالات الرؤى والاستخبارات السيبرانية" }, usd: "$0", kwd: "0" },
      { name: { en: "Free self-checks and tools", ar: "أدوات وتقييمات ذاتية مجانية" }, usd: "$0", kwd: "0" },
    ],
  },
  {
    id: "starter",
    name: { en: "Starter", ar: "البداية" },
    tagline: { en: "For individuals who want more practice", ar: "للأفراد الذين يريدون تدريبًا أكثر" },
    items: [
      {
        name: { en: "Labs Premium (individual)", ar: "المختبرات المميزة (للأفراد)" },
        usd: "$9",
        per: { en: "/ month", ar: "شهريًا" },
        kwd: "2.800",
        note: { en: "or $79 / year (about KWD 24.500)", ar: "أو 79 دولارًا سنويًا (نحو 24.500 د.ك)" },
        href: "/checkout/labs-premium",
        soon: true,
      },
    ],
  },
  {
    id: "team",
    name: { en: "Team", ar: "الفريق" },
    tagline: { en: "For teams that use AI at work", ar: "للفرق التي تستخدم الذكاء الاصطناعي في العمل" },
    highlight: true,
    items: [
      fromOffer("ai-data-exposure-session"),
      fromOffer("company-workshop"),
      {
        name: { en: "Labs Team", ar: "مختبرات الفريق" },
        usd: "$60",
        per: { en: "/ user / year", ar: "لكل مستخدم سنويًا" },
        kwd: "18.500",
        note: { en: "Minimum 10 users", ar: "بحد أدنى 10 مستخدمين" },
        topic: "Labs Team",
        soon: true,
      },
    ],
  },
  {
    id: "professional",
    name: { en: "Professional", ar: "الاحترافي" },
    tagline: { en: "For companies preparing for AI governance", ar: "للشركات التي تستعد لحوكمة الذكاء الاصطناعي" },
    items: [
      fromOffer("ai-governance-review"),
      fromOffer("aegis-pilot", {
        en: "Fully credited to an annual plan signed within 60 days",
        ar: "تُحتسب الرسوم كاملة من خطة سنوية تُوقَّع خلال 60 يومًا",
      }),
      {
        name: { en: "Bundle: Readiness Review + Aegis pilot", ar: "باقة: مراجعة الجاهزية + تجربة Aegis" },
        usd: "$3,500",
        kwd: "1,085",
        note: { en: "Save $500 against booking both separately", ar: "توفير 500 دولار مقارنة بحجزهما منفصلين" },
        topic: "Bundle: AI Governance Readiness Review + Aegis pilot",
      },
    ],
  },
  {
    id: "enterprise",
    name: { en: "Enterprise", ar: "المؤسسات" },
    tagline: { en: "For organizations governing many AI systems", ar: "للمؤسسات التي تحوكم أنظمة ذكاء اصطناعي متعددة" },
    items: [
      {
        name: { en: "GreenTrust annual (up to 15 AI systems)", ar: "GreenTrust السنوي (حتى 15 نظام ذكاء اصطناعي)" },
        usd: "$6,000",
        per: { en: "/ year", ar: "سنويًا" },
        kwd: "1,855",
        note: { en: "Invoiced annually", ar: "بفاتورة سنوية" },
        topic: "GreenTrust annual plan",
      },
    ],
  },
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "pricing",
    title: `${C.kicker[locale]} | CyberAbeer`,
    description: C.intro[locale],
    noIndex: true,
  });
}

function ItemRow({ item, l, premiumOpen }: { item: Item; l: AppLocale; premiumOpen: boolean }) {
  const isFree = item.usd === "$0";
  return (
    <li className="border-t border-border pt-4 first:border-t-0 first:pt-0" data-testid="pricing-item">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 font-medium text-text-primary">{item.name[l]}</span>
        {item.soon && !(item.href && premiumOpen) && <Badge variant="info">{C.soon[l]}</Badge>}
      </div>
      {isFree ? (
        <p className="mt-1 font-display text-lg font-bold text-text-primary">{C.free[l]}</p>
      ) : (
        <p className="mt-1">
          <span className="font-display text-lg font-bold text-text-primary" dir="ltr">
            {item.usd}
          </span>
          {item.per && <span className="ms-1 text-sm font-medium text-text-primary">{item.per[l]}</span>}
          <span className="ms-2 inline-block whitespace-nowrap text-xs text-text-secondary">
            {C.kwdPrefix[l]} <span dir="ltr">{item.kwd}</span> {C.kwdSuffix[l]}
          </span>
        </p>
      )}
      {item.note && <p className="mt-1 text-xs text-text-secondary">{item.note[l]}</p>}
      {!isFree && (
        <div className="mt-2">
          {item.href ? (
            <Link
              href={item.href}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              data-testid="labs-premium-link"
            >
              {C.details[l]}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          ) : item.offer ? (
            <Link
              href={`/checkout/${item.offer}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              data-testid={`checkout-link-${item.offer}`}
            >
              {C.details[l]}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              href={{ pathname: "/contact", query: { topic: item.topic ?? "" } }}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              data-testid="contact-link"
            >
              {C.ask[l]}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const premiumOpen = getCheckoutStatus().enabled && SUBSCRIPTION_PLAN_KEYS.some((k) => getPayPalPlanId(k) !== null);

  return (
    <div data-testid="pricing-page">
      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: C.kicker[l] }]} />
      </div>

      <section className="mx-auto max-w-3xl px-4 py-10 text-center tablet:py-14">
        <Badge variant="primary" className="mb-4">
          {C.kicker[l]}
        </Badge>
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-4xl">{C.title[l]}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-text-secondary">{C.intro[l]}</p>
      </section>

      {/* Plan ladder */}
      <section aria-labelledby="ladder-heading" className="mx-auto max-w-7xl px-4 pb-12 tablet:px-6">
        <h2 id="ladder-heading" className="text-center font-display text-xl font-semibold text-text-primary">
          {C.ladderHeading[l]}
        </h2>
        <ol className="mt-8 grid gap-4 tablet:grid-cols-2 desktop:grid-cols-5">
          {TIERS.map((tier, i) => (
            <li
              key={tier.id}
              data-testid={`tier-${tier.id}`}
              className={
                "flex flex-col rounded-lg border bg-surface p-5 " +
                (tier.highlight ? "border-primary ring-1 ring-primary" : "border-border")
              }
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted" dir="ltr">
                {i + 1} / {TIERS.length}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-text-primary">{tier.name[l]}</h3>
              <p className="mt-1 text-sm text-text-secondary">{tier.tagline[l]}</p>
              {tier.highlight && (
                <Badge variant="primary" className="mt-2 self-start">
                  {C.popular[l]}
                </Badge>
              )}
              <ul className="mt-4 flex-1 space-y-4">
                {tier.items.map((item) => (
                  <ItemRow key={item.name.en} item={item} l={l} premiumOpen={premiumOpen} />
                ))}
              </ul>
              {tier.freeLink && (
                <Button asChild variant="outline" size="sm" className="mt-5 whitespace-normal text-center">
                  <Link href="/labs">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {C.freeCta[l]}
                  </Link>
                </Button>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Fixed-price offers with checkout */}
      <section aria-labelledby="offers-heading" className="border-y border-border bg-surface-raised">
        <div className="mx-auto max-w-5xl px-4 py-12 tablet:px-6">
          <h2 id="offers-heading" className="font-display text-xl font-semibold text-text-primary">
            {C.offersHeading[l]}
          </h2>
          <p className="mt-2 text-sm text-text-secondary">{C.offersBody[l]}</p>
          <div className="mt-6 grid gap-4 tablet:grid-cols-2">
            {PAID_OFFER_KEYS.map((key) => {
              const o = PAID_OFFERS[key];
              return (
                <article key={key} className="flex flex-col rounded-lg border border-border bg-surface p-5" data-testid={`offer-card-${key}`}>
                  <h3 className="font-semibold text-text-primary">{o.title[l]}</h3>
                  <p className="mt-1">
                    <span className="font-display text-2xl font-bold text-text-primary" dir="ltr">
                      ${Number(o.priceUsd).toLocaleString("en-US")}
                    </span>
                    <span className="ms-2 inline-block whitespace-nowrap text-xs text-text-secondary">
                      {C.kwdPrefix[l]} <span dir="ltr">{o.priceKwd}</span> {C.kwdSuffix[l]}
                    </span>
                  </p>
                  <p className="mt-2 flex-1 text-sm text-text-secondary">{o.who[l]}</p>
                  <p className="mt-2 text-xs text-text-muted">{o.turnaround[l]}</p>
                  <div className="mt-4 flex flex-col gap-2 tablet:flex-row tablet:flex-wrap">
                    <Button asChild size="sm" className="whitespace-normal text-center">
                      <Link href={`/checkout/${key}`}>
                        {C.details[l]}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="whitespace-normal text-center">
                      <Link href={{ pathname: "/contact", query: { topic: o.contactTopic } }}>{C.invoice[l]}</Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Founding-client offer + payment terms */}
      <section className="mx-auto grid max-w-5xl gap-4 px-4 py-12 tablet:grid-cols-2 tablet:px-6">
        <div className="rounded-lg border border-primary bg-surface p-6" data-testid="founding-offer">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
            <Gift className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            {C.foundingHeading[l]}
          </h2>
          <p className="mt-2 text-sm text-text-secondary">{C.foundingBody[l]}</p>
          <Button asChild className="mt-4 whitespace-normal text-center">
            <Link href={{ pathname: "/contact", query: { topic: "Founding-client offer (20%)" } }} data-testid="founding-cta">
              <Tag className="h-4 w-4" aria-hidden="true" />
              {C.foundingCta[l]}
            </Link>
          </Button>
        </div>
        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
            <Info className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            {C.termsHeading[l]}
          </h2>
          <ul className="mt-2 list-disc space-y-2 ps-5 text-sm text-text-secondary">
            {C.terms.map((t) => (
              <li key={t.en}>{t[l]}</li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-4 whitespace-normal text-center">
            <Link href="/contact" data-testid="contact-cta">
              {C.contactCta[l]}
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
