import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardDescription } from "@/components/ui/card";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { LabsTrackCard } from "@/components/labs/labs-track-card";
import { DecisionLabsFeaturedCard } from "@/components/labs/decision-labs-featured-card";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { getVerifiedTestimonials } from "@/lib/content/social-proof";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import Image from "next/image";
import { COURSE_SERIES, COURSE_TITLE } from "@/lib/course/dap-course";
import { FlaskConical, Flag, ListChecks, Flame, Trophy, Medal, Zap } from "lucide-react";

/**
 * Production UX fix (2026-07-27): inline bilingual copy for the tracks
 * section and the closing CTA section, rather than routed through
 * messages/en.json and messages/ar.json. The previous version of this
 * page pulled the three cards from t.raw("tracks"), which is why they
 * had no href, no onClick, and no way to carry a category for
 * analytics: raw translated JSON has no room for that. Everything
 * else on this page (hero, "what it is", gamification, testimonials)
 * is unchanged and still uses the shared "labs" message namespace.
 *
 * Visual hierarchy revision (2026-07-27, same day): CyberAbeer Decision
 * Labs is the flagship product and must read as the dominant featured
 * experience, not one of three equally-weighted cards. This section
 * now renders Decision Labs as a large featured banner with its own
 * prominent CTA button, followed by a "Other ways to practice"
 * subheading and two visually secondary cards for CTF and Quick
 * Checks (smaller, lighter, using the existing LabsTrackCard).
 */
const featuredCopy = {
  kicker: { en: "Flagship experience", ar: "التجربة الرئيسية" },
  title: { en: "CyberAbeer Decision Labs", ar: "معامل قرار CyberAbeer" },
  body: {
    en: "Learn cybersecurity by doing.",
    ar: "تعلّم الأمن السيبراني بالممارسة.",
  },
  cta: { en: "Explore Decision Labs", ar: "استكشف معامل القرار" },
} as const;

/** Visual refresh (14 Dec 2026, CEO request): Canva artwork, alt text only (no page copy changed). */
const labsArt = {
  hero: { src: "/images/labs/hero.webp", alt: { en: "A glowing cyber shield in a digital cyber range", ar: "درع سيبراني مضيء داخل ميدان تدريب رقمي" } },
  decision: { src: "/images/labs/decision.webp", alt: { en: "An analyst in a white hijab choosing between paths on a holographic decision tree", ar: "محللة بحجاب أبيض تختار بين مسارات على شجرة قرارات ثلاثية الأبعاد" } },
  ctf: { src: "/images/labs/ctf.webp", alt: { en: "A flag planted on a server island in cyberspace, with locks breaking open", ar: "علم مغروس فوق جزيرة خوادم في الفضاء الرقمي وأقفال تنكسر" } },
  quick: { src: "/images/labs/quick.webp", alt: { en: "A stopwatch with a check-mark shield, a phishing email and a password lock", ar: "ساعة توقيت مع درع علامة صح ورسالة تصيّد وقفل كلمة مرور" } },
} as const;

const secondaryHeading = { en: "Other ways to practice", ar: "طرق أخرى للتدرب" } as const;

const trackCopy = {
  ctf: {
    title: { en: "Capture-the-Flag Challenges", ar: "تحديات Capture the Flag" },
    body: {
      en: "Standalone technical challenges: find the flag, prove the exploit.",
      ar: "تحديات تقنية مستقلة: ابحث عن العلَم وأثبت الاستغلال.",
    },
    cta: { en: "Explore CTF Challenges", ar: "استكشف تحديات CTF" },
  },
  quickCheck: {
    title: { en: "Quick Knowledge Checks", ar: "اختبارات سريعة للمعرفة" },
    body: {
      en: "3-5 minute exercises: one clue, one decision, immediate feedback.",
      ar: "تمارين مدتها 3-5 دقائق: علامة واحدة، قرار واحد، وتغذية راجعة فورية.",
    },
    cta: { en: "Try a Quick Challenge", ar: "جرّب اختبارًا سريعًا" },
  },
} as const;

const journeyCopy = {
  heading: { en: "Start Your Cyber Defender Journey", ar: "ابدأ رحلتك كمدافع سيبراني" },
  body: {
    en: "Practice cybersecurity through interactive simulations, visual investigations, and decision-based missions.",
    ar: "مارس الأمن السيبراني من خلال محاكاة تفاعلية وتحقيقات مرئية ومهام قائمة على اتخاذ القرار.",
  },
  primaryCta: { en: "Explore CyberAbeer Labs", ar: "استكشف CyberAbeer Labs" },
  secondaryCta: { en: "Try a Free Mission", ar: "جرّب مهمة مجانية" },
} as const;

/**
 * Book promo (2026-08-15): locale-matched infographic linking out to the
 * corresponding Amazon edition of Dr. Abeer's book. English readers see
 * the English infographic linking to the English edition; Arabic readers
 * see the Arabic infographic linking to the Arabic edition. Images live
 * in design-system/public/images (en-book.webp / ar-book.webp).
 */
const bookPromoCopy = {
  src: { en: "/images/en-book.webp", ar: "/images/ar-book.webp" },
  href: {
    en: "https://www.amazon.co.uk/dp/B0HDMJZ8PV",
    ar: "https://www.amazon.co.uk/dp/B0HDM96XVT",
  },
  alt: {
    en: "Think Like a Defender: CyberAbeer's Method for Security Decision-Making, available on Amazon",
    ar: "بعقلية المُدافع: منهج CyberAbeer لاتخاذ القرار الأمني، متوفر على أمازون",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildMetadata({ locale, path: "labs", title: t("labsTitle"), description: t("labsDescription") });
}

export default async function LabsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  const t = await getTranslations({ locale, namespace: "labs" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const testimonials = await getVerifiedTestimonials("labs");

  return (
    <div data-brand="labs">
      <JsonLd data={breadcrumbSchema(l, [{ name: tNav("labs"), path: "labs" }])} />

      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: tNav("labs") }]} />
      </div>

      {/* Hero: cinematic artwork band (visual refresh, 14 Dec 2026). */}
      <section className="relative isolate mx-auto mt-4 max-w-6xl overflow-hidden px-0 tablet:px-6">
        <div className="relative overflow-hidden bg-[#050d1a] tablet:rounded-3xl">
          <Image
            src={labsArt.hero.src}
            alt={labsArt.hero.alt[l]}
            fill
            priority
            sizes="(min-width: 1152px) 1104px, 100vw"
            className="object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050d1a] via-[#050d1a]/70 to-[#050d1a]/20 tablet:bg-gradient-to-r tablet:from-[#050d1a] tablet:via-[#050d1a]/75 tablet:to-transparent rtl:tablet:bg-gradient-to-l" aria-hidden="true" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(45,212,191,0.18),transparent_55%)]" aria-hidden="true" />
          <div className="relative max-w-2xl px-6 py-16 text-start tablet:px-12 tablet:py-24">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-300/40 bg-teal-300/10 px-3 py-1 text-xs font-semibold text-teal-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-300 motion-reduce:animate-none" aria-hidden="true" />
              {t("kicker")}
            </span>
            <h1 className="font-display text-4xl font-bold leading-tight text-white tablet:text-6xl">{t("heroTitle")}</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">{t("heroSubtitle")}</p>
            <div className="mt-8 flex flex-col gap-3 tablet:flex-row">
              <Button asChild size="lg" className="bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-lg shadow-teal-500/30 hover:opacity-95">
                <Link href="/labs/decision-labs">{journeyCopy.primaryCta[l]}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/5 text-white backdrop-blur hover:bg-white/10">
                <Link href="/challenge/first-defender">{journeyCopy.secondaryCta[l]}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* What it is */}
      <section className="mx-auto max-w-3xl px-4 pb-4 pt-14 text-center tablet:px-6">
        <h2 className="font-display text-2xl font-semibold text-text-primary">{t("whatHeading")}</h2>
        <p className="mt-3 text-text-secondary">{t("whatBody")}</p>
      </section>

      {/* Current course (Dec 2026): first of CyberAbeer Professional Training. */}
      <section className="mx-auto max-w-6xl px-4 pt-12 tablet:px-6">
        <Link href="/labs/digital-asset-protection" className="group flex flex-col gap-5 rounded-3xl bg-[#071426] p-7 text-white tablet:flex-row tablet:items-center tablet:justify-between tablet:p-9">
          <span>
            <span className="block font-semibold text-[#22c7e6]">{COURSE_SERIES[l]}</span>
            <span className="mt-1 block font-display text-2xl font-bold group-hover:underline tablet:text-3xl">{COURSE_TITLE[l]}</span>
            <span className="mt-2 block text-slate-300">{l === "ar" ? "5 أيام، 20 ساعة، كراسات بالعربية والإنجليزية ومختبرات عملية" : "5 days, 20 hours, Arabic and English workbooks and hands-on labs"}</span>
          </span>
          <span className="inline-flex h-12 shrink-0 items-center justify-center rounded-control bg-[#22c7e6] px-6 font-semibold text-[#071426]">{l === "ar" ? "افتح الدورة" : "Open the course"}</span>
        </Link>
        <p className="mt-4 text-center text-sm text-text-secondary">
          {l === "ar" ? "كل الدورات ومعامل القرار وتحديات CTF مؤهَّلة لساعات CPE ومرتبطة بمجالات CISSP وCISM وCISA. " : "Every course, Decision Lab and CTF challenge is CPE eligible and mapped to CISSP, CISM and CISA domains. "}
          <Link href="/cpe" className="font-medium text-primary hover:underline">{l === "ar" ? "كيف تسجّل ساعات CPE" : "How to claim CPEs"}</Link>
        </p>
      </section>

      {/* Tracks: Decision Labs is the flagship and must dominate this
          section visually. CTF and Quick Checks are secondary practice
          modes, shown smaller and below a "Other ways to practice"
          subheading (hierarchy directive, 2026-07-27). */}
      <section className="mx-auto max-w-6xl px-4 py-12 tablet:px-6">
        <DecisionLabsFeaturedCard
          locale={l}
          href="/labs/decision-labs"
          icon={<FlaskConical className="h-7 w-7" aria-hidden="true" />}
          kicker={featuredCopy.kicker[l]}
          title={featuredCopy.title[l]}
          body={featuredCopy.body[l]}
          ctaLabel={featuredCopy.cta[l]}
          image={{ src: labsArt.decision.src, alt: labsArt.decision.alt[l] }}
        />

        <h3 className="mt-10 text-center text-sm font-semibold uppercase tracking-wide text-text-muted">
          {secondaryHeading[l]}
        </h3>
        <div className="mt-4 grid gap-6 tablet:grid-cols-2">
          <LabsTrackCard
            locale={l}
            category="ctf"
            href="/labs/ctf"
            icon={<Flag className="h-5 w-5" aria-hidden="true" />}
            title={trackCopy.ctf.title[l]}
            body={trackCopy.ctf.body[l]}
            ctaLabel={trackCopy.ctf.cta[l]}
            accent="accent"
            image={{ src: labsArt.ctf.src, alt: labsArt.ctf.alt[l] }}
          />
          <LabsTrackCard
            locale={l}
            category="quick_check"
            href="/labs/quick-checks"
            icon={<ListChecks className="h-5 w-5" aria-hidden="true" />}
            title={trackCopy.quickCheck.title[l]}
            body={trackCopy.quickCheck.body[l]}
            ctaLabel={trackCopy.quickCheck.cta[l]}
            accent="success"
            image={{ src: labsArt.quick.src, alt: labsArt.quick.alt[l] }}
          />
        </div>
      </section>

      {/* Gamification: dark band with XP, streak and medal icons (visual refresh, 14 Dec 2026). */}
      <section className="relative overflow-hidden bg-[#06121f]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(212,165,44,0.16),transparent_60%)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-4 py-14 text-center tablet:px-6">
          <div className="flex items-center justify-center gap-4" aria-hidden="true">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-400/15 text-teal-300 ring-1 ring-teal-300/30"><Zap className="h-6 w-6" /></span>
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-400/15 text-orange-300 ring-1 ring-orange-300/30"><Flame className="h-7 w-7" /></span>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d4a52c]/15 text-[#f1cf6b] ring-1 ring-[#d4a52c]/40"><Medal className="h-6 w-6" /></span>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400/15 text-violet-300 ring-1 ring-violet-300/30"><Trophy className="h-6 w-6" /></span>
          </div>
          <h2 className="mt-5 font-display text-2xl font-semibold text-white">{t("gamificationHeading")}</h2>
          <p className="mt-3 text-slate-300">{t("gamificationBody")}</p>
        </div>
      </section>

      {/* Testimonials: only rendered if real, verified ones exist. */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-12 tablet:px-6">
          <div className="grid gap-6 tablet:grid-cols-2">
            {testimonials.map((testimonial) => (
              <Card key={testimonial.id}>
                <CardHeader>
                  <CardDescription className="text-base italic">&ldquo;{testimonial.quote}&rdquo;</CardDescription>
                  <p className="mt-2 text-sm font-semibold text-text-primary">{testimonial.authorName}</p>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Start Your Cyber Defender Journey: replaces the outdated
          "join the waitlist" section now that Decision Labs has live
          content (production UX fix, 2026-07-27). */}
      <section className="mx-auto max-w-xl px-4 py-16 text-center tablet:px-6">
        <h2 className="font-display text-2xl font-semibold text-text-primary">{journeyCopy.heading[l]}</h2>
        <p className="mt-3 text-text-secondary">{journeyCopy.body[l]}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 tablet:flex-row">
          <Button asChild size="lg" className="w-full tablet:w-auto">
            <Link href="/labs/decision-labs">{journeyCopy.primaryCta[l]}</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full tablet:w-auto">
            <Link href="/challenge/first-defender">{journeyCopy.secondaryCta[l]}</Link>
          </Button>
        </div>
      </section>

      {/* Book promo: locale-matched infographic linking to the
          corresponding Amazon book edition (2026-08-15). */}
      <section className="mx-auto max-w-3xl px-4 pb-16 text-center tablet:px-6">
        <a
          href={bookPromoCopy.href[l]}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block"
        >
          <img
            src={bookPromoCopy.src[l]}
            alt={bookPromoCopy.alt[l]}
            className="mx-auto w-full max-w-md rounded-lg shadow-md transition-transform hover:scale-[1.02]"
            loading="lazy"
          />
        </a>
      </section>
    </div>
  );
}
