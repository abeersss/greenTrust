"use server";

import { z } from "zod";
import { getCtfChallengeBySlug, normalizeCtfFlag, normalizeCtfStageAnswer } from "@/lib/ctf/challenges";
import type { CtfArtifact } from "@/lib/ctf/types";
import { actionError, actionSuccess, type ActionResult } from "./types";

/**
 * Server-side checks for CTF answers (anti-cheat, 14 Dec 2026). The flag,
 * the stage-unlock answers and every artifact after the first stage never
 * reach the browser; the player sends an answer, the server checks it, and
 * only then returns the next stage's artifact. Wrong answers stay free
 * and unlimited, as before.
 */

const answersSchema = z.object({
  slug: z.string().min(1).max(80),
  answers: z.array(z.string().max(200)).max(5),
});

/**
 * Verifies the stage answers in order and returns the artifacts they
 * unlock: answers[0] unlocks stage 1, answers[1] unlocks stage 2, and so
 * on. Stops at the first wrong answer. Used both when a player unlocks a
 * stage and when a returning player's saved progress is restored.
 */
export async function unlockCtfStages(
  input: z.infer<typeof answersSchema>
): Promise<ActionResult<{ unlockedStageIndex: number; artifacts: Record<number, CtfArtifact> }>> {
  const parsed = answersSchema.safeParse(input);
  if (!parsed.success) return actionError("Invalid input");
  const challenge = getCtfChallengeBySlug(parsed.data.slug);
  if (!challenge) return actionError("Unknown challenge");

  const artifacts: Record<number, CtfArtifact> = {};
  let unlockedStageIndex = 0;
  for (let i = 0; i < parsed.data.answers.length && i < challenge.stages.length - 1; i += 1) {
    const expected = challenge.stages[i]?.unlockAnswer;
    if (!expected || normalizeCtfStageAnswer(parsed.data.answers[i] ?? "") !== expected) break;
    unlockedStageIndex = i + 1;
    const next = challenge.stages[i + 1];
    if (next) artifacts[i + 1] = next.artifact;
  }
  return actionSuccess({ unlockedStageIndex, artifacts });
}

const flagSchema = z.object({ slug: z.string().min(1).max(80), flag: z.string().max(200) });

export async function checkCtfFlag(input: z.infer<typeof flagSchema>): Promise<ActionResult<{ correct: boolean }>> {
  const parsed = flagSchema.safeParse(input);
  if (!parsed.success) return actionError("Invalid input");
  const challenge = getCtfChallengeBySlug(parsed.data.slug);
  if (!challenge) return actionError("Unknown challenge");

  return actionSuccess({ correct: normalizeCtfFlag(parsed.data.flag) === challenge.flag.toUpperCase() });
}
