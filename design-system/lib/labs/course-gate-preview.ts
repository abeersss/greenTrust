import { COURSE_LABS } from "@/lib/course/lab-data";
import { EXERCISES, findExercise } from "@/lib/course/exercises";
import type { LabGatePreview } from "@/lib/labs/gate-previews";

/**
 * Gate preview for the Digital Asset Protection course pages
 * (/labs/digital-asset-protection/[lab]), task 38, 30 Dec 2026.
 * Built only from the generated course data, so it never drifts from
 * the course: the first three steps, the exercise's planned duration
 * and its format (team, pairs, individual). No medal or XP is shown
 * because course exercises do not award badges. Quizzes have no steps
 * and keep the plain login card.
 */
const HEADING = { en: "What you will do", ar: "ما الذي ستفعله" };
const BODY = {
  en: "Create your free account to open it, and you come straight back to this page.",
  ar: "أنشئ حسابك المجاني لتفتحه، وتعود مباشرة إلى هذه الصفحة.",
};

export function courseGatePreview(slug: string): LabGatePreview | undefined {
  const exercise = findExercise(slug);
  const lab = Object.prototype.hasOwnProperty.call(COURSE_LABS, slug) ? COURSE_LABS[slug] : undefined;
  const steps = exercise?.steps ?? lab?.steps ?? [];
  if (steps.length < 3) return undefined;
  const timing = exercise ?? (lab ? EXERCISES.find((e) => e.id === lab.exercise) : undefined);
  return {
    heading: HEADING,
    practise: steps.slice(0, 3),
    time: timing?.duration,
    format: timing?.kind,
    body: BODY,
  };
}
