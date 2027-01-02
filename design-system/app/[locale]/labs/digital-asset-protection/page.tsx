import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CalendarDays, Clock, FlaskConical, Languages, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { LabStorageScope } from "@/components/labs/lab-storage-scope";
import { CourseDays } from "@/components/course/course-days";
import { CpeAlignmentCard } from "@/components/cpe/cpe-alignment-card";
import { COURSE_ALIGNMENT, COURSE_HOURS } from "@/lib/cpe/alignment";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, learningResourceSchema } from "@/lib/seo/schema";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { COURSE_AIM, COURSE_DAYS, COURSE_DISCLAIMER, COURSE_PATH, COURSE_REFS, COURSE_SAFETY, COURSE_SERIES, COURSE_TITLE } from "@/lib/course/dap-course";

/**
 * Course page: Cybersecurity and Digital Asset Protection. First course
 * in the CyberAbeer Professional Training series. Text for the five days
 * comes from lib/course/dap-course.ts, so a second course needs a data
 * file and a copy of this page. Trainer guides, slides and answer keys
 * must never be added to private-downloads/ or public/.
 */
const PATH = COURSE_PATH.slice(1);
const D = {
  desc: {
    en: "A practical five-day course for Information Systems staff: assets, risk, networks and access, incident response and continuity, with Arabic and English workbooks and hands-on labs.",
    ar: "دورة عملية من خمسة أيام لموظفي نظم المعلومات: الأصول والمخاطر والشبكات والوصول والاستجابة للحوادث والاستمرارية، مع كراسات بالعربية والإنجليزية ومختبرات عملية.",
  },
  /** Search-result description (155 characters or less); desc stays the on-page intro. */
  metaDesc: {
    en: "A practical five-day course for IS staff: assets, risk, networks and access, incident response and continuity, with Arabic and English workbooks and labs.",
    ar: "دورة عملية من خمسة أيام لموظفي نظم المعلومات: الأصول والمخاطر والشبكات والوصول والاستجابة للحوادث والاستمرارية، مع كراسات بالعربية والإنجليزية ومختبرات.",
  },
  facts: [
    { icon: CalendarDays, t: { en: "5 days", ar: "5 أيام" } },
    { icon: Clock, t: { en: "20 training hours", ar: "20 ساعة تدريبية" } },
    { icon: Languages, t: { en: "Arabic and English", ar: "العربية والإنجليزية" } },
    { icon: FlaskConical, t: { en: "Hands-on labs every day", ar: "مختبرات عملية كل يوم" } },
  ],
  start: { en: "Go to the five days", ar: "انتقل إلى الأيام الخمسة" },
  ask: { en: "Ask about this course", ar: "استفسر عن الدورة" },
  goal: { en: "Course goal", ar: "هدف الدورة" },
  who: { en: "Who it is for", ar: "الفئة المستهدفة" },
  whoB: { en: "Information Systems Department employees. Basic knowledge of servers, email and databases is enough.", ar: "موظفو إدارة نظم المعلومات. تكفي معرفة أساسية بالخوادم والبريد وقواعد البيانات." },
  how: { en: "How you will learn", ar: "كيف ستتعلم" },
  howB: { en: "You join a team that protects Long Ling, a fictional public authority. Each day you use what you built the day before, from the asset list to the final crisis.", ar: "تنضم إلى فريق يحمي هيئة لونج لينج، وهي جهة عامة خيالية. وتستخدم كل يوم ما بنيته في اليوم السابق، من سجل الأصول حتى الأزمة الأخيرة." },
  out: { en: "After the course you can", ar: "بعد الدورة تستطيع أن" },
  outs: [
    { en: "Build and maintain a digital asset inventory with real owners", ar: "تبني سجل أصول رقمية له مالكون فعليون وتحافظ عليه" },
    { en: "Write, score and defend a cybersecurity risk", ar: "تكتب خطراً سيبرانياً وتقيّمه وتدافع عن تقييمك" },
    { en: "Place network, encryption and access controls where they matter", ar: "تضع ضوابط الشبكة والتشفير والوصول في مكانها الصحيح" },
    { en: "Respond to an incident without destroying evidence", ar: "تستجيب لحادث دون إتلاف الأدلة" },
    { en: "Set recovery targets and restore services in the right order", ar: "تحدد أهداف التعافي وتستعيد الخدمات بالترتيب الصحيح" },
  ],
  days: { en: "Daily learning materials", ar: "المواد التدريبية اليومية" },
  daysB: { en: "Log in with your free account to download the workbooks and open the labs.", ar: "سجّل الدخول بحسابك المجاني لتحميل الكراسات وفتح المختبرات." },
  more: { en: "Additional resources", ar: "مصادر إضافية" },
  ctaH: { en: "Bring this course to your team", ar: "قدّم هذه الدورة لفريقك" },
  ctaB: { en: "Tell us how many people you have and which dates suit you.", ar: "أخبرنا بعدد المتدربين والمواعيد المناسبة لكم." },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({ locale, path: PATH, title: `${COURSE_TITLE[locale]} | CyberAbeer`, description: D.metaDesc[locale] });
}

export default async function CoursePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  return (
    <div data-brand="labs">
      <PageViewTracker event="course_viewed" props={{ locale: l, course: "digital-asset-protection" }} />
      <JsonLd
        data={[
          breadcrumbSchema(l, [{ name: tNav("labs"), path: "labs" }, { name: COURSE_TITLE[l], path: PATH }]),
          learningResourceSchema({ locale: l, path: PATH, name: COURSE_TITLE[l], description: D.desc[l], isFree: true }),
        ]}
      />
      <LabStorageScope userId={data.user?.id ?? null} />
      <div className="mx-auto max-w-6xl px-4 pt-8 tablet:px-6">
        <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: tNav("labs"), href: "/labs" }, { label: COURSE_TITLE[l] }]} />
      </div>

      <section className="mx-auto mt-4 max-w-6xl tablet:px-6">
        <div className="relative overflow-hidden bg-[#071426] text-white tablet:rounded-3xl">
          <div className="absolute inset-0 bg-[linear-gradient(#22c7e612_1px,transparent_1px),linear-gradient(90deg,#22c7e612_1px,transparent_1px)] bg-[size:56px_56px]" aria-hidden="true" />
          <ShieldCheck className="absolute -bottom-10 end-6 hidden h-80 w-80 text-[#22c7e6]/15 tablet:block" strokeWidth={1} aria-hidden="true" />
          <div className="relative max-w-3xl px-6 py-14 tablet:px-12 tablet:py-20">
            <p className="font-semibold text-[#22c7e6]">{COURSE_SERIES[l]}</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight tablet:text-5xl">{COURSE_TITLE[l]}</h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-300">{D.desc[l]}</p>
            <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-3">
              {D.facts.map((f) => (
                <li key={f.t.en} className="flex items-center gap-2 font-medium"><f.icon className="h-5 w-5 text-[#c9a227]" aria-hidden="true" />{f.t[l]}</li>
              ))}
            </ul>
            <div className="mt-9 flex flex-col gap-3 tablet:flex-row">
              <Button asChild size="lg" className="bg-[#22c7e6] text-[#071426] hover:bg-cyan-300"><a href="#days">{D.start[l]}</a></Button>
              <Button asChild size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10"><Link href="/contact">{D.ask[l]}</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 tablet:px-6 desktop:grid-cols-2">
        <div className="space-y-7">
          <div><h2 className="font-display text-2xl font-semibold">{D.goal[l]}</h2><p className="mt-2 text-text-secondary">{COURSE_AIM[l]}</p></div>
          <div><h2 className="font-display text-2xl font-semibold">{D.who[l]}</h2><p className="mt-2 text-text-secondary">{D.whoB[l]}</p></div>
          <div><h2 className="font-display text-2xl font-semibold">{D.how[l]}</h2><p className="mt-2 text-text-secondary">{D.howB[l]}</p></div>
        </div>
        <div className="rounded-card bg-surface-tint p-7">
          <h2 className="font-display text-2xl font-semibold">{D.out[l]}</h2>
          <ol className="mt-4 space-y-4">
            {D.outs.map((o, i) => (
              <li key={o.en} className="flex gap-3">
                <a href={`#day-${i + 1}`} aria-label={`${l === "ar" ? "اليوم" : "Day"} ${i + 1}: ${COURSE_DAYS[i]!.title[l]}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-text-on-primary">{i + 1}</a>
                <span className="pt-1">{o[l]}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="days" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 tablet:px-6">
        <h2 className="font-display text-3xl font-bold">{D.days[l]}</h2>
        <p className="mb-6 mt-2 text-text-secondary">{D.daysB[l]}</p>
        <CourseDays locale={l} />
        <p className="mt-6 text-sm text-text-muted">{COURSE_SAFETY[l]}</p>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-14 tablet:px-6">
        <CpeAlignmentCard locale={l} alignment={COURSE_ALIGNMENT} courseHours={COURSE_HOURS} />
      </div>

      <section className="mx-auto max-w-6xl px-4 pb-14 tablet:px-6">
        <h2 className="font-display text-2xl font-semibold">{D.more[l]}</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-3 tablet:grid-cols-2">
          {COURSE_REFS.map((r) => (
            <li key={r.href}><a href={r.href} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-primary hover:underline">{r.title}</a></li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-text-muted">{COURSE_DISCLAIMER[l]}</p>
      </section>

      <section className="bg-[#071426] px-4 py-14 text-center text-white">
        <h2 className="font-display text-2xl font-semibold tablet:text-3xl">{D.ctaH[l]}</h2>
        <p className="mt-3 text-slate-300">{D.ctaB[l]}</p>
        <Button asChild size="lg" className="mt-6 bg-[#22c7e6] text-[#071426] hover:bg-cyan-300"><Link href="/contact">{D.ask[l]}</Link></Button>
      </section>
    </div>
  );
}
