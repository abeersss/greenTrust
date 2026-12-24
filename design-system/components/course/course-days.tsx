"use client";

import * as React from "react";
import { CheckCircle2, ChevronRight, ClipboardCheck, Download, FlaskConical, Medal, PencilLine } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { trackEvent } from "@/lib/analytics/track";
import { downloadHref } from "@/lib/downloads";
import { cn } from "@/lib/utils";
import { readProgress, saveProgress, type CourseProgress } from "@/lib/course/progress";
import { exerciseSlug } from "@/lib/course/slug";
import { COURSE_DAYS, COURSE_PATH, type CourseDay } from "@/lib/course/dap-course";

type L = "en" | "ar";
const C = {
  day: { en: "Day", ar: "اليوم" },
  material: { en: "Training workbook", ar: "كراسة المتدرب" },
  exercises: { en: "Practical exercises", ar: "التمارين العملية" },
  labs: { en: "Labs for this day", ar: "مختبرات هذا اليوم" },
  topics: { en: "What you will learn", ar: "ماذا ستتعلم" },
  ar: { en: "Arabic PDF", ar: "PDF عربي" },
  en: { en: "English PDF", ar: "PDF إنجليزي" },
  isNew: { en: "New", ar: "جديد" },
  quiz: { en: "Take the daily assessment", ar: "ابدأ تقييم اليوم" },
  progress: { en: "Your progress", ar: "تقدّمك" },
  hint: { en: "Kept in this browser for your account.", ar: "يُحفظ في هذا المتصفح لحسابك." },
  best: { en: "Best", ar: "أفضل نتيجة" },
  of: { en: "of", ar: "من" },
} as const;

/** A day is complete at 3 of 3: workbook downloaded, a lab opened or scored, assessment passed (75 = 6 of 8). */
function dayDone(d: CourseDay, p: CourseProgress): number {
  return Number(Boolean(p[`wb-${d.n}`])) + Number(d.labs.some((l) => p[labId(l.href)])) + Number((p[`quiz-${d.n}`] ?? 0) >= 75);
}
const labId = (href: string) => (href.startsWith(COURSE_PATH) ? href.slice(COURSE_PATH.length + 1) : `open:${href}`);

export function CourseDays({ locale }: { locale: L }) {
  const [p, setP] = React.useState<CourseProgress>({});
  React.useEffect(() => setP(readProgress()), []);
  const total = COURSE_DAYS.length * 3;
  const done = COURSE_DAYS.reduce((n, d) => n + dayDone(d, p), 0);
  const next = `/${locale}${COURSE_PATH}`;
  const file = (name: string, label: string, id: string, day: number, kind: string, lang: string) => (
    <a
      href={downloadHref({ file: name }, locale, next)}
      hrefLang={lang}
      onClick={() => {
        setP(saveProgress(id, 1));
        trackEvent("course_download", { course: "digital-asset-protection", day, kind, file_lang: lang, locale });
      }}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-text-primary transition-colors hover:border-primary hover:bg-surface-tint"
    >
      <Download className="h-4 w-4 text-primary" aria-hidden="true" />
      {label}
    </a>
  );
  return (
    <div>
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-semibold">{C.progress[locale]}</p>
          <p className="text-sm text-text-muted">{done} {C.of[locale]} {total}</p>
        </div>
        <div role="progressbar" aria-label={C.progress[locale]} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="mt-3 h-3 overflow-hidden rounded-full bg-surface-tint">
          <div className="h-full rounded-full bg-gradient-to-r from-[#0b7a80] to-[#22c7e6] transition-[width] duration-slow rtl:bg-gradient-to-l" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-text-muted">{C.hint[locale]}</p>
      </div>

      <ol className="mt-6 space-y-6">
        {COURSE_DAYS.map((d) => {
          const full = dayDone(d, p) === 3;
          const quiz = p[`quiz-${d.n}`];
          return (
            <li key={d.n} id={`day-${d.n}`} className="scroll-mt-24 overflow-hidden rounded-card border border-border bg-surface shadow-sm">
              <div className="flex items-center gap-5 bg-[#071426] px-5 py-5 text-white tablet:px-7">
                <span className="font-display text-5xl font-bold leading-none text-[#22c7e6]" aria-hidden="true">{d.n}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl font-semibold tablet:text-2xl">
                    <span className="sr-only">{C.day[locale]} {d.n}: </span>{d.title[locale]}
                  </h3>
                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-300"><Medal className="h-4 w-4 shrink-0 text-[#c9a227]" aria-hidden="true" />{d.medal[locale]}</p>
                </div>
                {full && <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-400" aria-label={locale === "ar" ? "اليوم مكتمل" : "Day complete"} />}
              </div>
              <div className="grid gap-7 p-5 tablet:p-7 desktop:grid-cols-2">
                <div className="space-y-6">
                  <div>
                    <h4 className="font-semibold">{C.material[locale]}</h4>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {file(d.files.workbook.ar, C.ar[locale], `wb-${d.n}`, d.n, "workbook", "ar")}
                      {file(d.files.workbook.en, C.en[locale], `wb-${d.n}`, d.n, "workbook", "en")}
                    </div>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 font-semibold"><PencilLine className="h-4 w-4 text-primary" aria-hidden="true" />{C.exercises[locale]}</h4>
                    <ul className="mt-3 divide-y divide-border overflow-hidden rounded-control border border-border">
                      {d.exercises.map((e) => (
                        <li key={e.id}>
                          <Link href={`${COURSE_PATH}/${exerciseSlug(e.id)}`} className="group flex min-h-11 items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-surface-tint">
                            <span className="font-semibold tabular-nums text-primary">{e.id}</span>
                            <span className="flex-1 text-text-primary group-hover:underline">{e.title[locale]}</span>
                            {p[`done-${e.id}`] ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success-600" aria-label={locale === "ar" ? "مكتمل" : "Done"} /> : <ChevronRight className="h-4 w-4 shrink-0 text-text-muted rtl:rotate-180" aria-hidden="true" />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {file(d.files.exercises.ar, C.ar[locale], `ex-${d.n}`, d.n, "exercises", "ar")}
                      {file(d.files.exercises.en, C.en[locale], `ex-${d.n}`, d.n, "exercises", "en")}
                    </div>
                  </div>
                  <details className="text-sm">
                    <summary className="cursor-pointer font-semibold text-primary">{C.topics[locale]}</summary>
                    <ul className="mt-2 list-disc space-y-1 ps-5 text-text-secondary">{d.topics.map((t) => <li key={t.en}>{t[locale]}</li>)}</ul>
                  </details>
                </div>
                <div>
                  <h4 className="flex items-center gap-2 font-semibold"><FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />{C.labs[locale]}</h4>
                  <ul className="mt-3 space-y-3">
                    {d.labs.map((l) => {
                      const id = labId(l.href);
                      const best = l.isNew ? p[id] : undefined;
                      return (
                        <li key={l.href}>
                          <Link href={l.href} onClick={() => { if (!l.isNew) setP(saveProgress(id, 1)); trackEvent("course_lab_opened", { lab: l.href, day: d.n, locale }); }} className="group block rounded-control border border-border p-4 transition-colors hover:border-primary hover:bg-surface-tint">
                            <span className="flex flex-wrap items-center gap-2 font-semibold text-text-primary group-hover:underline">
                              {l.title[locale]}
                              {l.isNew && <span className="rounded-full bg-[#c9a227] px-2 py-0.5 text-xs font-bold text-[#071426]">{C.isNew[locale]}</span>}
                              {best !== undefined && <span className="text-xs font-medium text-success-600">{C.best[locale]}: {best}</span>}
                            </span>
                            <span className="mt-1 block text-sm text-text-secondary">{l.desc[locale]}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <Link href={`${COURSE_PATH}/quiz-${d.n}`} className={cn("mt-4 inline-flex h-11 items-center gap-2 rounded-control px-5 text-sm font-semibold", "bg-primary text-text-on-primary hover:bg-primary-hover")}>
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    {C.quiz[locale]}{quiz !== undefined && ` (${C.best[locale]}: ${quiz})`}
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
