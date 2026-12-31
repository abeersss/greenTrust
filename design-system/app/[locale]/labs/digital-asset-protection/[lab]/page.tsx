import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { LabLoginGate } from "@/components/labs/lab-login-gate";
import { LabStorageScope } from "@/components/labs/lab-storage-scope";
import { courseGatePreview } from "@/lib/labs/course-gate-preview";
import { CourseLab } from "@/components/course/course-lab";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { COURSE_PATH, COURSE_SAFETY, COURSE_TITLE } from "@/lib/course/dap-course";
import { COURSE_LABS } from "@/lib/course/lab-data";
import { findExercise } from "@/lib/course/exercises";
import { CourseExercise } from "@/components/course/course-exercise";
import { CpeAlignmentCard } from "@/components/cpe/cpe-alignment-card";
import { courseAlignment } from "@/lib/cpe/alignment";

type Params = Promise<{ locale: string; lab: string }>;
const find = (lab: string) => {
  const ex = findExercise(lab);
  if (ex) return { title: ex.title, day: ex.day, exercise: ex.id, desc: ex.goal };
  return Object.prototype.hasOwnProperty.call(COURSE_LABS, lab) ? COURSE_LABS[lab] : undefined;
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, lab } = await params;
  const meta = find(lab);
  if (!isAppLocale(locale) || !meta) notFound();
  return buildMetadata({ locale, path: `${COURSE_PATH.slice(1)}/${lab}`, title: `${meta.title[locale]} | CyberAbeer`, description: meta.desc[locale], noIndex: /^(quiz|exercise)-/.test(lab) });
}

export default async function CourseLabPage({ params }: { params: Params }) {
  const { locale, lab } = await params;
  const meta = find(lab);
  if (!isAppLocale(locale) || !meta) notFound();
  const l = locale as AppLocale;
  const exercise = findExercise(lab);
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  return (
    <div data-brand="labs" className="mx-auto max-w-6xl px-4 py-8 tablet:px-6 tablet:py-10">
      <PageViewTracker event="course_lab_viewed" props={{ locale: l, lab }} />
      <LabStorageScope userId={user?.id ?? null} />
      <SiteBreadcrumb items={[{ label: tNav("labs"), href: "/labs" }, { label: COURSE_TITLE[l], href: COURSE_PATH }, { label: meta.title[l] }]} />
      <p className="mt-6 text-sm font-semibold text-primary">
        {l === "ar" ? `اليوم ${meta.day}` : `Day ${meta.day}`}
        {meta.exercise && (l === "ar" ? ` · التمرين ${meta.exercise}` : ` · Exercise ${meta.exercise}`)}
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold tablet:text-4xl">{meta.title[l]}</h1>
      <p className="mt-3 max-w-3xl text-lg text-text-secondary">{meta.desc[l]}</p>
      <div className="mt-8">{user ? exercise ? <CourseExercise exercise={exercise} locale={l} /> : <CourseLab lab={lab} locale={l} /> : <LabLoginGate locale={l} next={`/${l}${COURSE_PATH}/${lab}`} preview={courseGatePreview(lab)} />}</div>
      {courseAlignment(lab, meta.day) && <CpeAlignmentCard locale={l} alignment={courseAlignment(lab, meta.day)!} className="mt-10" />}
      <p className="mt-10 text-sm text-text-muted">{COURSE_SAFETY[l]}</p>
      <Link href={`${COURSE_PATH}#day-${meta.day}`} className="mt-4 inline-flex items-center gap-2 font-medium text-primary hover:underline">
        {l === "ar" ? "العودة إلى مواد اليوم" : "Back to the day’s materials"}
        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </Link>
    </div>
  );
}
