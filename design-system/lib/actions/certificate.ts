"use server";

import { z } from "zod";
import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { actionError, actionSuccess, type ActionResult } from "./types";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { CTF_BADGE_KEYS } from "@/lib/challenges/keys";
import { computeExposure, TOKENS, isCertificatePass } from "@/lib/challenges/ai-data-exposure";

/**
 * CTF Completion Certificate (2026-08-03, founder instruction):
 * "having 80% for each CTF and finishing it all the user gets a
 * certificate by his name ... which should show ref or QR to
 * authenticate across cyberabeer.com with my sign Dr. Abeer
 * Alshammari." A certificate is only issuable once a learner holds
 * all six CTF badges (CTF_BADGE_KEYS, lib/challenges/keys.ts), and a
 * badge only exists once claimForUser (lib/actions/challenge.ts) has
 * awarded it -- which itself only happens at score >= BADGE_PASS_SCORE
 * (80). So "all six badges present" is already the strict, server-side
 * "80%+ on every flag" check; there is nothing client-supplied to
 * trust here.
 *
 * The certificate itself lives at /certificate/[referenceCode], a
 * public route (no login required to *view* one): the whole point of
 * a shareable certificate is that anyone with the link or the printed
 * QR code can land on cyberabeer.com and see it confirmed as genuine.
 * Only *issuing* a new certificate requires being logged in as the
 * person who earned it -- verifyCertificate below deliberately returns
 * only the handful of fields safe to show a stranger (name, reference
 * code, issue date), never the owning user_id or any account details.
 */

const CTF_CERTIFICATE_TYPE = "ctf_completion";

export interface CtfCompletionStatus {
  totalChallenges: number;
  completedChallenges: number;
  /** Badge keys (e.g. "flag_hidden_in_plain_sight") this user has
   * actually earned, out of CTF_BADGE_KEYS. Added so the CTF Path rail
   * (components/ctf/ctf-path-rail.tsx) can mark each individual
   * challenge node complete rather than only showing an aggregate
   * count -- the count alone can't say *which* flags are done. */
  completedBadgeKeys: string[];
  allComplete: boolean;
  certificateReference: string | null;
  signedIn: boolean;
  /** The signed-in user's name on file (profiles.full_name, set at
   * registration), or null if that field is somehow empty. Founder
   * instruction (2026-08-04): "make sure that the certificate has
   * the name of the user account otherwise he should enter the name
   * before issuing." The claim UI uses this to skip straight to a
   * one-click confirm when the account already has a name, and only
   * falls back to a free-text prompt when it doesn't. */
  accountFullName: string | null;
}

/**
 * Read-only progress check, safe to call from a Server Component on
 * every /labs/ctf page load (no rate limit needed -- it never writes).
 * Returns a "not signed in" shape rather than an error, since an
 * anonymous visitor browsing the CTF hub is the normal case, not a
 * failure.
 */
export async function getCtfCompletionStatus(): Promise<CtfCompletionStatus> {
  const totalChallenges = CTF_BADGE_KEYS.length;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      totalChallenges,
      completedChallenges: 0,
      completedBadgeKeys: [],
      allComplete: false,
      certificateReference: null,
      signedIn: false,
      accountFullName: null,
    };
  }

  try {
    const admin = createSupabaseServiceRoleClient();
    const { completedChallenges, allComplete, completedBadgeKeys } = await countEarnedCtfBadges(admin, user.id);

    let certificateReference: string | null = null;
    if (allComplete) {
      const { data: existing } = await admin
        .from("ctf_certificates")
        .select("reference_code")
        .eq("user_id", user.id)
        .eq("certificate_type", CTF_CERTIFICATE_TYPE)
        .maybeSingle();
      certificateReference = existing?.reference_code ?? null;
    }

    const accountFullName = await getAccountFullName(admin, user.id);

    return {
      totalChallenges,
      completedChallenges,
      completedBadgeKeys,
      allComplete,
      certificateReference,
      signedIn: true,
      accountFullName,
    };
  } catch (err) {
    console.error("getCtfCompletionStatus failed", err);
    return {
      totalChallenges,
      completedChallenges: 0,
      completedBadgeKeys: [],
      allComplete: false,
      certificateReference: null,
      signedIn: true,
      accountFullName: null,
    };
  }
}

/**
 * profiles.full_name is set once at registration (registerUser,
 * lib/actions/auth.ts) and is the account's name of record -- the
 * single source of truth issueCertificate below trusts over anything
 * a client might submit. Returns null (rather than throwing) on a
 * missing/blank value so callers can treat "no name on file" as a
 * normal case, not an error.
 */
async function getAccountFullName(
  admin: ReturnType<typeof createSupabaseServiceRoleClient>,
  userId: string
): Promise<string | null> {
  const { data } = await admin.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  const name = (data?.full_name as string | null | undefined)?.trim();
  return name && name.length > 0 ? name : null;
}

/**
 * Shared by getCtfCompletionStatus and issueCertificate so the "how
 * many of the six flags has this user actually earned" logic -- the
 * one piece that must never drift between the progress display and
 * the server-side gate on issuing a certificate -- lives in exactly
 * one place.
 */
async function countEarnedCtfBadges(
  admin: ReturnType<typeof createSupabaseServiceRoleClient>,
  userId: string
): Promise<{ completedChallenges: number; allComplete: boolean; completedBadgeKeys: string[] }> {
  const { data: badgeDefs, error: badgeDefErr } = await admin.from("badges").select("id, key").in("key", CTF_BADGE_KEYS);
  if (badgeDefErr) throw badgeDefErr;

  const idToKey = new Map((badgeDefs ?? []).map((row) => [row.id as string, row.key as string]));
  const badgeIds = [...idToKey.keys()];
  if (badgeIds.length === 0) {
    return { completedChallenges: 0, allComplete: false, completedBadgeKeys: [] };
  }

  const { data: earned, error: earnedErr } = await admin
    .from("user_badges")
    .select("badge_id")
    .eq("user_id", userId)
    .in("badge_id", badgeIds);
  if (earnedErr) throw earnedErr;

  const earnedIds = new Set((earned ?? []).map((row) => row.badge_id as string));
  const completedBadgeKeys = [...earnedIds].map((id) => idToKey.get(id)).filter((key): key is string => Boolean(key));
  const completedChallenges = completedBadgeKeys.length;
  return { completedChallenges, allComplete: completedChallenges >= CTF_BADGE_KEYS.length, completedBadgeKeys };
}

// fullName is optional here (2026-08-04 founder instruction: "make
// sure that the certificate has the name of the user account
// otherwise he should enter the name before issuing"): issueCertificate
// below always prefers the account's own profiles.full_name over
// whatever the client sends, and only falls back to this field --
// making it required in practice -- when the account has no name on
// file yet.
const issueCertificateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
});

export interface IssuedCertificate {
  referenceCode: string;
  fullName: string;
  issuedAt: string;
}

export async function issueCertificate(
  input: z.infer<typeof issueCertificateSchema>
): Promise<ActionResult<IssuedCertificate>> {
  const parsed = issueCertificateSchema.safeParse(input);
  if (!parsed.success) {
    return actionError("Please enter your full name as you'd like it to appear on the certificate.");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return actionError("You must be logged in to claim your certificate.");
  }

  const ip = await getClientIp();
  const rateLimit = await checkRateLimit(`certificate-issue:${ip}`);
  if (!rateLimit.success) {
    return actionError("Too many attempts. Please try again in a minute.");
  }

  try {
    const admin = createSupabaseServiceRoleClient();

    // Re-verify completion server-side; the client's "all six done"
    // banner is a UI convenience, never the source of truth.
    const { allComplete } = await countEarnedCtfBadges(admin, user.id);
    if (!allComplete) {
      return actionError("You need to capture all six CTF flags (80%+ on each) before claiming a certificate.");
    }

    // Name resolution (2026-08-04 founder instruction: "make sure
    // that the certificate has the name of the user account
    // otherwise he should enter the name before issuing"). The
    // account's own profiles.full_name is always the source of
    // truth when it exists -- a client can never override it, which
    // also closes off a learner typing a different name than the
    // one their account was registered under. Only when the account
    // has no name on file does the client-submitted fullName get
    // used, and that value is then saved back to the profile so the
    // account itself has a name going forward, not just this one
    // certificate.
    const accountFullName = await getAccountFullName(admin, user.id);
    const finalName = accountFullName ?? parsed.data.fullName;
    if (!finalName) {
      return actionError("Please enter your full name as you'd like it to appear on the certificate.");
    }
    if (!accountFullName) {
      const { error: profileUpdateErr } = await admin
        .from("profiles")
        .update({ full_name: finalName })
        .eq("id", user.id);
      if (profileUpdateErr) {
        // Best-effort: a failed profile backfill should never block
        // certificate issuance itself.
        console.error("issueCertificate: could not backfill profiles.full_name", profileUpdateErr);
      }
    }

    // Idempotent: a learner who already has a certificate gets the
    // existing one back rather than a duplicate, and rather than being
    // able to silently rename it after the fact (which would undercut
    // the verification page's whole purpose).
    const { data: existing, error: existingErr } = await admin
      .from("ctf_certificates")
      .select("reference_code, full_name, issued_at")
      .eq("user_id", user.id)
      .eq("certificate_type", CTF_CERTIFICATE_TYPE)
      .maybeSingle();
    if (existingErr) throw existingErr;
    if (existing) {
      return actionSuccess({
        referenceCode: existing.reference_code as string,
        fullName: existing.full_name as string,
        issuedAt: existing.issued_at as string,
      });
    }

    // 36^8 (~2.8 trillion) possible codes; a handful of retries on the
    // vanishingly unlikely event of a collision against the unique
    // constraint is far simpler than a separate sequence/lookup table.
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const referenceCode = generateReferenceCode();
      const { data: inserted, error: insertErr } = await admin
        .from("ctf_certificates")
        .insert({
          user_id: user.id,
          certificate_type: CTF_CERTIFICATE_TYPE,
          full_name: finalName,
          reference_code: referenceCode,
        })
        .select("reference_code, full_name, issued_at")
        .single();
      if (!insertErr && inserted) {
        return actionSuccess({
          referenceCode: inserted.reference_code as string,
          fullName: inserted.full_name as string,
          issuedAt: inserted.issued_at as string,
        });
      }
      lastError = insertErr;
    }
    throw lastError ?? new Error("Could not generate a unique certificate reference code.");
  } catch (err) {
    console.error("issueCertificate failed", err);
    return actionError("Could not issue your certificate. Please try again.");
  }
}

function generateReferenceCode(): string {
  // e.g. "CA-7F3A9C21" -- an 8-character uppercase hex code derived
  // from crypto.randomUUID(), which is available in the Next.js server
  // runtime with no extra npm dependency (a deliberate choice after
  // this session's build failures: nothing here is worth risking
  // another dependency-related production break over).
  const raw = crypto.randomUUID().replace(/-/g, "").toUpperCase();
  return `CA-${raw.slice(0, 8)}`;
}

export interface CertificateVerification {
  found: boolean;
  fullName: string | null;
  issuedAt: string | null;
  referenceCode: string | null;
  /** Which achievement the certificate is for ("ctf_completion" or
   * "ai_data_exposure"); the public page picks its wording from this. */
  certificateType?: string;
  /** Display-safe result figures stored at issue time (AI Data Exposure:
   * protection and usefulness percentages). */
  metadata?: Record<string, unknown>;
}

/**
 * The public verification lookup behind /certificate/[referenceCode].
 * Deliberately returns only display-safe fields -- never the owning
 * user_id, email, or any other account detail -- since this is reached
 * by anyone with the link or the printed QR code, not just the
 * certificate holder.
 */
export async function verifyCertificate(referenceCode: string): Promise<CertificateVerification> {
  const normalized = referenceCode.trim().toUpperCase();
  if (!/^CA-[A-F0-9]{8}$/.test(normalized)) {
    return { found: false, fullName: null, issuedAt: null, referenceCode: null };
  }

  try {
    const admin = createSupabaseServiceRoleClient();
    const { data, error } = await admin
      .from("ctf_certificates")
      .select("full_name, issued_at, reference_code, certificate_type, metadata")
      .eq("reference_code", normalized)
      .in("certificate_type", [CTF_CERTIFICATE_TYPE, AI_DATA_EXPOSURE_CERTIFICATE_TYPE])
      .maybeSingle();
    if (error || !data) {
      return { found: false, fullName: null, issuedAt: null, referenceCode: null };
    }
    return {
      found: true,
      fullName: data.full_name as string,
      issuedAt: data.issued_at as string,
      referenceCode: data.reference_code as string,
      certificateType: data.certificate_type as string,
      metadata: (data.metadata as Record<string, unknown> | null) ?? {},
    };
  } catch (err) {
    console.error("verifyCertificate failed", err);
    return { found: false, fullName: null, issuedAt: null, referenceCode: null };
  }
}

/**
 * AI Data Exposure Challenge certificate (2026-12-05, founder
 * instruction: align the challenge with the site's certificate flow,
 * put the learner's registered name on it, and show what was actually
 * achieved). Same table, same CA-XXXXXXXX reference codes and the same
 * public /certificate/[referenceCode] verification page as the CTF
 * certificate; only certificate_type differs.
 *
 * The challenge itself runs in the browser, so the client's score is
 * never trusted: the visitor's redaction choices are sent here and the
 * result is recomputed server-side with the same computeExposure used
 * on screen. A certificate is issued only for a sent message with
 * every secret removed and a combined score of 80 or more.
 */
const AI_DATA_EXPOSURE_CERTIFICATE_TYPE = "ai_data_exposure";
const TOKEN_IDS = new Set(TOKENS.map((t) => t.id));

const aiCertificateSchema = z.object({
  redacted: z.array(z.string().max(64)).max(TOKENS.length),
  mode: z.enum(["send", "withhold"]),
  fullName: z.string().trim().min(2).max(120).optional(),
});

export interface CertificateAccountStatus {
  signedIn: boolean;
  accountFullName: string | null;
}

/** Signed-in state and the account's name of record, for the claim panel. */
export async function getCertificateAccountStatus(): Promise<CertificateAccountStatus> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { signedIn: false, accountFullName: null };
  try {
    const admin = createSupabaseServiceRoleClient();
    return { signedIn: true, accountFullName: await getAccountFullName(admin, user.id) };
  } catch {
    return { signedIn: true, accountFullName: null };
  }
}

export async function issueAiDataExposureCertificate(
  input: z.infer<typeof aiCertificateSchema>
): Promise<ActionResult<IssuedCertificate>> {
  const parsed = aiCertificateSchema.safeParse(input);
  if (!parsed.success) {
    return actionError("Please enter your full name as you'd like it to appear on the certificate.");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return actionError("You must be logged in to claim your certificate.");
  }

  const ip = await getClientIp();
  const rateLimit = await checkRateLimit(`certificate-issue:${ip}`);
  if (!rateLimit.success) {
    return actionError("Too many attempts. Please try again in a minute.");
  }

  const redacted = new Set(parsed.data.redacted.filter((id) => TOKEN_IDS.has(id)));
  const result = computeExposure(redacted, parsed.data.mode);
  if (!isCertificatePass(result)) {
    return actionError("This certificate needs every secret removed, with a score of 80 or more. Try the challenge again.");
  }

  try {
    const admin = createSupabaseServiceRoleClient();
    const accountFullName = await getAccountFullName(admin, user.id);
    const finalName = accountFullName ?? parsed.data.fullName;
    if (!finalName) {
      return actionError("Please enter your full name as you'd like it to appear on the certificate.");
    }
    if (!accountFullName) {
      const { error: profileUpdateErr } = await admin.from("profiles").update({ full_name: finalName }).eq("id", user.id);
      if (profileUpdateErr) console.error("issueAiDataExposureCertificate: could not backfill full_name", profileUpdateErr);
    }

    const { data: existing, error: existingErr } = await admin
      .from("ctf_certificates")
      .select("reference_code, full_name, issued_at")
      .eq("user_id", user.id)
      .eq("certificate_type", AI_DATA_EXPOSURE_CERTIFICATE_TYPE)
      .maybeSingle();
    if (existingErr) throw existingErr;
    if (existing) {
      return actionSuccess({
        referenceCode: existing.reference_code as string,
        fullName: existing.full_name as string,
        issuedAt: existing.issued_at as string,
      });
    }

    let lastError: unknown = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { data: inserted, error: insertErr } = await admin
        .from("ctf_certificates")
        .insert({
          user_id: user.id,
          certificate_type: AI_DATA_EXPOSURE_CERTIFICATE_TYPE,
          full_name: finalName,
          reference_code: generateReferenceCode(),
          metadata: { protection: result.protection, usefulness: result.usefulness, score: result.score },
        })
        .select("reference_code, full_name, issued_at")
        .single();
      if (!insertErr && inserted) {
        return actionSuccess({
          referenceCode: inserted.reference_code as string,
          fullName: inserted.full_name as string,
          issuedAt: inserted.issued_at as string,
        });
      }
      lastError = insertErr;
    }
    throw lastError ?? new Error("Could not generate a unique certificate reference code.");
  } catch (err) {
    console.error("issueAiDataExposureCertificate failed", err);
    return actionError("Could not issue your certificate. Please try again.");
  }
}
