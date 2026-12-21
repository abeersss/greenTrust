import "server-only";
import type { ChallengeKey } from "./keys";
import { SOC_ALERTS, SOC_INVESTIGATION_BUDGET, computeSocNightShiftScore } from "./soc-night-shift";
import { BOARD_CASES, REVIEW_BUDGET, computeGRCLScore } from "./grcl-innovation";
import { DATA_ASSETS, AUDIT_BUDGET, computeDataGuardianScore } from "./data-guardian";
import { AGENT_CASES, INVESTIGATION_BUDGET, computeAgentZeroScore } from "./agent-zero";
import {
  EVIDENCE_ITEMS,
  canSubmitVerdict,
  computePhishingHunterScore,
  type PhishingHunterStepsState,
} from "./phishing-hunter";
import {
  NETWORK_GUARDIAN_MISSIONS,
  computeMissionScore,
  computeOverallResult,
  type MissionId,
} from "./network-guardian";
import { TOKENS, computeExposure, labsProgress } from "./ai-data-exposure";
import { auctionRunFromSteps } from "./agent-permission-auction";
import { getCtfChallengeBySlug, CTF_CHALLENGES, normalizeCtfFlag } from "@/lib/ctf/challenges";

/**
 * Anti-cheat (Dr. Abeer's instruction, 14 Dec 2026): the score, XP and
 * "completed" status of a lab run are worked out HERE, on the server,
 * from what the player actually did (their decisions, the evidence they
 * opened, the controls they placed, the flag they found). Whatever
 * score/XP the browser sends is ignored, so a run can't be faked by
 * sending "100" to the server.
 *
 * Every input is validated against the lab's own data: unknown ids are
 * dropped, investigation budgets are enforced, and a run only counts as
 * completed when every decision in it was actually made.
 */
export interface ServerScore {
  completed: boolean;
  score: number;
  xp: number;
}

const NONE: ServerScore = { completed: false, score: 0, xp: 0 };

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Decision labs: five cases, two clues each, a limited budget. */
function scoreDecisionLab<D extends string>(
  steps: Obj,
  caseIds: string[],
  clueIds: string[],
  budget: number,
  allowedDecisions: readonly D[],
  compute: (s: { decisions: Partial<Record<string, D>>; investigatedClueIds: string[] }) => { score: number; xp: number }
): ServerScore {
  const rawDecisions = asObj(steps.decisions);
  const decisions: Partial<Record<string, D>> = {};
  for (const id of caseIds) {
    const d = rawDecisions[id];
    if (typeof d === "string" && (allowedDecisions as readonly string[]).includes(d)) decisions[id] = d as D;
  }
  const investigatedClueIds = [...new Set(asStrings(steps.investigatedClueIds).filter((c) => clueIds.includes(c)))].slice(
    0,
    budget
  );
  const completed = caseIds.every((id) => decisions[id] !== undefined);
  const { score, xp } = compute({ decisions, investigatedClueIds });
  return { completed, score, xp };
}

function clueIdsOf(items: { clues: { id: string }[] }[]): string[] {
  return items.flatMap((i) => i.clues.map((c) => c.id));
}

export function scoreLabRunOnServer(challengeKey: ChallengeKey, rawSteps: unknown): ServerScore {
  const steps = asObj(rawSteps);

  switch (challengeKey) {
    case "soc_alert_triage_shift_one":
      return scoreDecisionLab(
        steps,
        SOC_ALERTS.map((a) => a.id),
        clueIdsOf(SOC_ALERTS),
        SOC_INVESTIGATION_BUDGET,
        ["escalate", "monitor", "close"] as const,
        (s) => computeSocNightShiftScore(s as Parameters<typeof computeSocNightShiftScore>[0])
      );
    case "grcl_innovation_under_fire":
      return scoreDecisionLab(
        steps,
        BOARD_CASES.map((c) => c.id),
        clueIdsOf(BOARD_CASES),
        REVIEW_BUDGET,
        ["approve", "approve_with_conditions", "send_back", "reject"] as const,
        (s) => computeGRCLScore(s as Parameters<typeof computeGRCLScore>[0])
      );
    case "data_guardian_classify_and_protect":
      return scoreDecisionLab(
        steps,
        DATA_ASSETS.map((a) => a.id),
        clueIdsOf(DATA_ASSETS),
        AUDIT_BUDGET,
        ["restrict", "monitor_access", "leave_open"] as const,
        (s) => computeDataGuardianScore(s as Parameters<typeof computeDataGuardianScore>[0])
      );
    case "agent_zero_ai_trust_officer":
      return scoreDecisionLab(
        steps,
        AGENT_CASES.map((c) => c.id),
        clueIdsOf(AGENT_CASES),
        INVESTIGATION_BUDGET,
        ["allow", "add_human_approval", "revoke_permission", "terminate_session"] as const,
        (s) => computeAgentZeroScore(s as Parameters<typeof computeAgentZeroScore>[0])
      );

    case "first_defender_spot_the_phish": {
      // Phishing Hunter (it kept the old First Defender key).
      const evidenceIds = EVIDENCE_ITEMS.map((e) => e.id);
      const verdictRaw = asObj(steps.verdict);
      const hints = Number(steps.hintsUsed);
      const state: PhishingHunterStepsState = {
        investigatedEvidenceIds: [...new Set(asStrings(steps.investigatedEvidenceIds).filter((id) => evidenceIds.includes(id)))],
        toolOpens: asObj(steps.toolOpens) as PhishingHunterStepsState["toolOpens"],
        hintsUsed: (hints === 1 || hints === 2 ? hints : 0) as 0 | 1 | 2,
        revealed: steps.revealed === true,
        verdict:
          typeof verdictRaw.classification === "string" && typeof verdictRaw.exposure === "string"
            ? ({
                classification: verdictRaw.classification,
                exposure: verdictRaw.exposure,
                responseActions: asStrings(verdictRaw.responseActions),
              } as PhishingHunterStepsState["verdict"])
            : null,
      };
      const completed = state.verdict !== null && canSubmitVerdict(state);
      const { score, xp } = computePhishingHunterScore(state);
      return { completed, score, xp };
    }

    case "network_defense_build_the_shield": {
      const missionState = asObj(steps.missionState);
      const results = NETWORK_GUARDIAN_MISSIONS.map((mission) => {
        const ms = asObj(missionState[mission.id as MissionId]);
        const placed = [...new Set(asStrings(ms.placedControls))]
          .filter((c) => (mission.availableControls as string[]).includes(c))
          .slice(0, mission.controlBudget);
        const hintsUsed = Math.min(2, Math.max(0, Number(ms.hintsUsed) || 0));
        return {
          played: Array.isArray(ms.placedControls) && placed.length > 0,
          result: computeMissionScore({
            missionId: mission.id,
            placedControls: placed as Parameters<typeof computeMissionScore>[0]["placedControls"],
            hintsUsed,
          }),
        };
      });
      const completed = results.every((r) => r.played);
      const overall = computeOverallResult(results.filter((r) => r.played).map((r) => r.result));
      return { completed, score: overall.score, xp: overall.xp };
    }

    case "ai_data_exposure_redact_before_send": {
      const tokenIds = new Set(TOKENS.map((t) => t.id));
      const redacted = new Set(asStrings(steps.redacted).filter((id) => tokenIds.has(id)));
      const mode = steps.mode === "withhold" ? "withhold" : "send";
      const { score, xp } = labsProgress(computeExposure(redacted, mode));
      return { completed: true, score, xp };
    }

    case "agent_permission_auction_least_privilege": {
      // Unknown lot ids are dropped; a run over the 8-point risk budget
      // (impossible in the lab UI) is rejected outright.
      const run = auctionRunFromSteps(steps);
      return run ? { completed: run.deployed, score: run.score, xp: run.xp } : NONE;
    }

    default: {
      const ctf = CTF_CHALLENGES.find((c) => c.challengeKey === challengeKey);
      if (!ctf) return NONE;
      const full = getCtfChallengeBySlug(ctf.slug)!;
      const solved =
        typeof steps.submittedFlag === "string" && normalizeCtfFlag(steps.submittedFlag) === full.flag.toUpperCase();
      const hintIds = [...new Set(asStrings(steps.hintsUsed))];
      const cost = hintIds.reduce((sum, id) => sum + (full.hints.find((h) => h.id === id)?.cost ?? 0), 0);
      const score = Math.max(0, 100 - cost);
      return { completed: solved, score, xp: Math.round(full.xpReward * (score / 100)) };
    }
  }
}
