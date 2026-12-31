"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Clock, Download, FlaskConical, Medal, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics/track";
import { downloadHref } from "@/lib/downloads";
import { readProgress, saveProgress } from "@/lib/course/progress";
import { COURSE_DAYS, COURSE_PATH } from "@/lib/course/dap-course";
import { EXERCISES, exerciseSlug, type Exercise } from "@/lib/course/exercises";

/** Name of the lab an exercise uses, from the course day plan. */
function labTitle(x: Exercise) {
  for (const d of COURSE_DAYS) for (const l of d.labs) if (l.href === x.lab) return l.title;
  return null;
}

/** The step that tells the trainee to open the lab: the first one that names it, else the first step. */
function labStep(x: Exercise) {
  const i = x.steps.findIndex((s) => /\blab\b|open .*(guardian|hunter|shift|innovation)|wireshark|مختبر/i.test(`${s.en} ${s.ar}`));
  return i < 0 ? 0 : i;
}

/**
 * Dr. Abeer, 31 Dec 2026: filling every cell was too strict; every
 * exercise needs a reasonable number of answers, never the full sheet.
 * Rule: half the worksheet cells, at least 3 and at most MIN_ANSWERS (6).
 * 25 sheets: 5-6 cells -> 3, 8 -> 4, 9-10 -> 5, 12+ -> 6. Discussion notes
 * stay optional. answersNeeded returns how many more are needed (0 = ready).
 */
const MIN_ANSWERS = 6;
function requiredAnswers(x: Exercise): number {
  const n = answerCells(x).length;
  return Math.min(n, MIN_ANSWERS, Math.max(3, Math.ceil(n / 2)));
}
function answerCells(x: Exercise): string[] {
  return x.rows.flatMap((r, i) => r.flatMap((c, j) => (c ? [] : [`${i}-${j}`])));
}
function answersNeeded(x: Exercise, v: Record<string, string>): number {
  const cells = answerCells(x);
  const need = requiredAnswers(x);
  const have = cells.filter((k) => (v[k] ?? "").trim().length > 0).length;
  return Math.max(0, need - have);
}

/**
 * One workbook exercise as a page: same goal, case material, steps,
 * worksheet and discussion questions as the printed book. Entries stay in
 * this browser and are never sent anywhere. The trainer holds the model
 * answers; none are on this page.
 */
type L = "en" | "ar";
const T = {
  goal: { en: "Goal", ar: "الهدف" },
  material: { en: "Case material", ar: "مادة الحالة" },
  steps: { en: "Instructions", ar: "التعليمات" },
  sheet: { en: "Worksheet", ar: "ورقة العمل" },
  saved: { en: "Your entries are kept in this browser only. Your trainer reviews the answers with you.", ar: "تُحفظ إجاباتك في هذا المتصفح فقط، ويراجعها معك المدرب." },
  discuss: { en: "Discuss with your team", ar: "ناقش مع مجموعتك" },
  notes: { en: "My observations", ar: "ملاحظاتي" },
  lab: { en: "Open the lab", ar: "افتح المختبر" },
  pdf: { en: "Print version (PDF)", ar: "نسخة للطباعة (PDF)" },
  done: { en: "Mark as done", ar: "أنهيت التمرين" },
  isDone: { en: "Exercise done", ar: "التمرين مكتمل" },
  next: { en: "Next exercise", ar: "التمرين التالي" },
  backCourse: { en: "Back to the course page", ar: "العودة إلى صفحة الدورة" },
  openLab: { en: "Open the lab", ar: "افتح المختبر" },
  guide: {
    en: (n: number) => `Write at least ${n} answers in the worksheet before you mark the exercise as done.`,
    ar: (n: number) => `اكتب ${n} إجابات على الأقل في ورقة العمل قبل أن تُنهي التمرين.`,
  },
  progress: { en: (h: number, n: number) => `${h} of ${n} answers so far.`, ar: (h: number, n: number) => `أجبت حتى الآن عن ${h} من ${n}.` },
  more: { en: (m: number) => `Add ${m} more ${m === 1 ? "answer" : "answers"} first.`, ar: (m: number) => (m === 1 ? "أضف إجابة واحدة أخرى أولاً." : m === 2 ? "أضف إجابتين أخريين أولاً." : `أضف ${m} إجابات أخرى أولاً.`) },
  points: { en: "points", ar: "نقطة" },
  row: { en: "Row", ar: "الصف" },
  nokeep: { en: "This browser is not keeping your entries. Copy them before you leave the page.", ar: "لا يحفظ هذا المتصفح إجاباتك. انسخها قبل مغادرة الصفحة." },
} as const;

export function CourseExercise({ exercise: x, locale }: { exercise: Exercise; locale: L }) {
  // The prefix is one that LabStorageScope clears when the account changes.
  const key = `cyberabeer_challenge_course_dap_${exerciseSlug(x.id)}`;
  const [v, setV] = React.useState<Record<string, string>>({});
  const [done, setDone] = React.useState(false);
  const [keeps, setKeeps] = React.useState(true);
  const [missing, setMissing] = React.useState<number | null>(null);
  const idx = EXERCISES.findIndex((e) => e.id === x.id);
  const nextEx = idx >= 0 ? EXERCISES[idx + 1] : undefined;
  const lab = x.lab ? labTitle(x) : null;
  const labAt = labStep(x);
  const need = requiredAnswers(x);
  React.useEffect(() => {
    try {
      const s: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
      const saved = s && typeof s === "object" ? (s as Record<string, string>) : {};
      setV(saved);
      // An exercise marked done with an incomplete worksheet (allowed before
      // this check existed) shows as not done until the sheet is filled.
      setDone(Boolean(readProgress()[`done-${x.id}`]) && answersNeeded(x, saved) === 0);
    } catch {
      setKeeps(false);
      setDone(Boolean(readProgress()[`done-${x.id}`]));
    }
  }, [key, x.id]);
  function set(cell: string, text: string) {
    const next = { ...v, [cell]: text };
    setV(next);
    if (missing !== null) setMissing(answersNeeded(x, next) || null);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setKeeps(false);
    }
  }
  const field = "block w-full resize-y rounded-md border border-border-strong bg-surface px-3 py-2 text-base text-text-primary outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 tablet:text-sm";
  const wide = x.columns.length > 5;
  return (
    <div className="space-y-9">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-text-secondary">
        <span className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" aria-hidden="true" />{x.kind[locale]}</span>
        <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" aria-hidden="true" />{x.duration[locale]}</span>
        <span className="flex items-center gap-2"><Medal className="h-4 w-4 text-primary" aria-hidden="true" />{x.points} {T.points[locale]}</span>
      </div>

      <div className="flex flex-wrap gap-3">
        {x.lab && (
          <Button asChild size="lg">
            <Link href={x.lab} onClick={() => trackEvent("course_lab_opened", { lab: x.lab!, day: x.day, locale })}>
              <FlaskConical className="h-4 w-4" aria-hidden="true" />{T.lab[locale]}
            </Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <a href={downloadHref({ file: `CyberAbeer_Day${x.day}_Exercises_${locale.toUpperCase()}_v1.0.pdf` }, locale, `/${locale}${COURSE_PATH}/${exerciseSlug(x.id)}`)}>
            <Download className="h-4 w-4" aria-hidden="true" />{T.pdf[locale]}
          </a>
        </Button>
      </div>

      <div className={cn("grid gap-6", x.material && "desktop:grid-cols-2")}>
        <section>
          <h2 className="font-display text-xl font-semibold">{T.steps[locale]}</h2>
          <ol className="mt-3 space-y-3">
            {x.steps.map((s, i) => (
              <li key={s.en} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-text-on-primary" aria-hidden="true">{i + 1}</span>
                <span className="pt-0.5">
                  {s[locale]}
                  {x.lab && i === labAt && (
                    <>
                      {" "}
                      <Link href={x.lab} className="font-semibold text-primary underline underline-offset-4" onClick={() => trackEvent("course_lab_opened", { lab: x.lab!, day: x.day, locale })}>
                        {lab ? `${T.openLab[locale]}: ${lab[locale]}` : T.openLab[locale]}
                      </Link>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {x.material && (
          <section className="rounded-card bg-surface-tint p-6">
            <h2 className="font-display text-xl font-semibold">{T.material[locale]}</h2>
            <p className="mt-3 whitespace-pre-line leading-loose text-text-primary">{x.material[locale]}</p>
          </section>
        )}
      </div>

      <section>
        <h2 className="font-display text-xl font-semibold">{T.sheet[locale]}</h2>
        <p className="mb-4 mt-1 text-sm text-text-muted">{T.saved[locale]}</p>
        {!keeps && <p role="alert" className="mb-4 text-sm font-medium text-danger-600">{T.nokeep[locale]}</p>}
        <div className="tablet:overflow-x-auto tablet:rounded-card tablet:border tablet:border-border">
          <table className={cn("block w-full text-start tablet:table", wide && "tablet:min-w-[60rem]")}>
            <thead className="hidden bg-[#071426] text-white tablet:table-header-group">
              <tr>{x.columns.map((c) => <th key={c.en} scope="col" className="px-3 py-3 text-start text-sm font-semibold">{c[locale]}</th>)}</tr>
            </thead>
            <tbody className="block space-y-4 tablet:table-row-group tablet:space-y-0">
              {x.rows.map((r, i) => (
                <tr key={i} className="block space-y-3 rounded-card border border-border p-4 align-top tablet:table-row tablet:border-0 tablet:border-t tablet:p-0">
                  {r.map((cell, j) => {
                    const col = x.columns[j]![locale];
                    return (
                      <td key={j} className={cn("block tablet:table-cell tablet:p-2 tablet:align-top", cell && "tablet:min-w-[12rem] tablet:max-w-[22rem] tablet:px-3 tablet:py-3")}>
                        {cell ? (
                          <span className={cn("block text-sm font-semibold", j > 0 && "break-all font-mono text-xs font-normal")} dir={j > 0 ? "ltr" : undefined}>{cell[locale]}</span>
                        ) : (
                          <label className="block">
                            <span className="mb-1 block text-xs font-medium text-text-muted tablet:sr-only">{col}<span className="sr-only"> · {T.row[locale]} {i + 1}</span></span>
                            <textarea data-cell={`${i}-${j}`} rows={wide || x.rows.length > 9 ? 1 : 2} dir="auto" maxLength={2000} value={v[`${i}-${j}`] ?? ""} onChange={(e) => set(`${i}-${j}`, e.target.value)} className={field} />
                          </label>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="max-w-3xl">
        <h2 className="font-display text-xl font-semibold">{T.discuss[locale]}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5">{x.discuss.map((q) => <li key={q.en}>{q[locale]}</li>)}</ul>
        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-semibold">{T.notes[locale]}</span>
          <textarea rows={3} dir="auto" maxLength={4000} value={v.notes ?? ""} onChange={(e) => set("notes", e.target.value)} className={field} />
        </label>
        {done ? (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p role="status" className="flex items-center gap-2 font-semibold text-success-600"><CheckCircle2 className="h-5 w-5" aria-hidden="true" />{T.isDone[locale]}</p>
            <Button asChild size="lg" className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-start">
              <Link href={nextEx ? `${COURSE_PATH}/${exerciseSlug(nextEx.id)}` : COURSE_PATH}>
                {nextEx ? `${T.next[locale]}: ${nextEx.id} ${nextEx.title[locale]}` : T.backCourse[locale]}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-text-secondary">
              {T.guide[locale](need)} {T.progress[locale](need - answersNeeded(x, v), need)}
            </p>
            {missing !== null && missing > 0 && (
              <p role="alert" className="mt-2 text-sm font-medium text-danger-600">{T.more[locale](missing)}</p>
            )}
            <Button
              type="button"
              size="lg"
              className="mt-4"
              onClick={() => {
                const left = answersNeeded(x, v);
                if (left > 0) {
                  setMissing(left);
                  const empty = answerCells(x).find((k) => !(v[k] ?? "").trim());
                  if (empty) document.querySelector<HTMLTextAreaElement>(`textarea[data-cell="${empty}"]`)?.focus();
                  return;
                }
                setMissing(null);
                saveProgress(`done-${x.id}`, 1);
                setDone(true);
                trackEvent("course_exercise_done", { exercise: x.id, locale });
              }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />{T.done[locale]}
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
