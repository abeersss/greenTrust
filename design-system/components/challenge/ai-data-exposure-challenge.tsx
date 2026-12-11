"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { pick } from "@/lib/challenges/bilingual";
import {
  TOKENS,
  MESSAGE,
  SECRET_COUNT,
  computeExposure,
  resultTitle,
  isCertificatePass,
  labsProgress,
  AI_DATA_EXPOSURE_CHALLENGE_KEY,
  type ExposureResult,
  type SendMode,
} from "@/lib/challenges/ai-data-exposure";
import { trackEvent } from "@/lib/analytics/track";
import { AiDataExposureCertificateClaim } from "./ai-data-exposure-certificate";
import { InlineRegisterForm } from "./inline-register-form";
import { getOrCreateAnonId } from "@/lib/challenges/anon-session";
import { saveAnonymousChallengeProgress, claimChallengeForCurrentUser } from "@/lib/actions/challenge";
import type { AppLocale } from "@/lib/i18n/config";
import { Bot, Check, Copy, EyeOff, Send, ShieldAlert, ShieldCheck, Ban, RotateCcw, Share2, Clock, Sparkles, Award } from "lucide-react";

type Screen = "intro" | "edit" | "reveal";

const COPY = {
  kicker: { en: "CyberAbeer Decision Labs · AI Data Exposure Challenge", ar: "معامل قرار CyberAbeer · تحدي تسرّب البيانات إلى الذكاء الاصطناعي" },
  title: { en: "Would you hit Send?", ar: "هل كنت ستضغط إرسال؟" },
  intro: {
    en: "It's 4:52 pm. Jane in Finance needs a board summary by 5. She has pasted her notes into the company's AI assistant. It is an approved enterprise plan, but every prompt is still stored in the vendor's chat history. You have one minute to clean the message before it goes.",
    ar: "الساعة 4:52 مساءً. تحتاج جين من الإدارة المالية إلى ملخص لمجلس الإدارة قبل الخامسة، وقد ألصقت ملاحظاتها في مساعد الذكاء الاصطناعي المعتمد في الشركة، وهو اشتراك مؤسسي، لكن كل رسالة تبقى محفوظة في سجل المحادثات لدى المزوّد. أمامك دقيقة واحدة لتنظيف الرسالة قبل إرسالها.",
  },
  rules: {
    en: "Tap anything you would redact. Tap again to undo. Then send it, or decide it should not go to AI at all.",
    ar: "اضغط على أي جزء تريد حجبه، واضغط مرة أخرى للتراجع. ثم أرسل الرسالة، أو قرر ألا تُرسل إلى الذكاء الاصطناعي أصلًا.",
  },
  fictional: { en: "All names, numbers and keys are fictional.", ar: "جميع الأسماء والأرقام والمفاتيح وهمية." },
  start: { en: "Start the clock", ar: "ابدأ المؤقت" },
  chatHeader: { en: "Company AI assistant (enterprise plan) · new chat", ar: "مساعد الذكاء الاصطناعي في الشركة (اشتراك مؤسسي) · محادثة جديدة" },
  redactedCount: { en: "redacted", ar: "محجوب" },
  send: { en: "Send to AI", ar: "أرسل إلى الذكاء الاصطناعي" },
  withhold: { en: "Don't use AI for this", ar: "لا تستخدم الذكاء الاصطناعي لهذا" },
  seconds: { en: "s", ar: "ث" },
  providerHolds: { en: "What the AI vendor now stores", ar: "ما أصبح مخزّنًا لدى مزوّد الذكاء الاصطناعي الآن" },
  protection: { en: "Secrets protected", ar: "الأسرار المحمية" },
  usefulness: { en: "Answer still useful", ar: "فائدة الإجابة" },
  leakedHeading: { en: "What leaked", ar: "ما الذي تسرّب" },
  overHeading: { en: "What you over-redacted", ar: "ما حجبته دون داعٍ" },
  noLeaks: {
    en: "No identifiers, credentials or personal data reached the vendor. The approved assistant still got what it needed to write the summary.",
    ar: "لم يصل إلى المزوّد أي معرّف أو بيانات اعتماد أو بيانات شخصية، وحصل المساعد المعتمد على ما يحتاجه لكتابة الملخص.",
  },
  withholdBody: {
    en: "Zero exposure, but the summary is late and the next person under pressure pastes it into a personal AI account you can't see. Blocking alone is not enough: people need a safe way to say yes.",
    ar: "لا تسرّب على الإطلاق، لكن الملخص تأخر، والموظف التالي تحت الضغط سيلصقه في حساب ذكاء اصطناعي شخصي لا تراه. المنع وحده لا يكفي: يحتاج الناس طريقة آمنة لقول نعم.",
  },
  tradeoffHeading: { en: "The trade-off", ar: "المعادلة الصعبة" },
  tradeoff: {
    en: "Every word you remove protects someone, and every word you remove costs the answer something. Good AI governance keeps the business point and strips the identifiers.",
    ar: "كل كلمة تحذفها تحمي أحدًا، وكل كلمة تحذفها تُضعف الإجابة. الحوكمة الجيدة للذكاء الاصطناعي تُبقي جوهر العمل وتنزع المعرّفات.",
  },
  controlHeading: { en: "Use this tomorrow: the 3R rule for AI prompts", ar: "طبّقها غدًا: قاعدة الخطوات الثلاث لأوامر الذكاء الاصطناعي" },
  controls: [
    {
      en: "Replace people and clients with roles: Client A, Approver, Employee B.",
      ar: "استبدل: ضع الأدوار بدل الأشخاص والعملاء، مثل العميل أ والمعتمِد والموظف ب.",
    },
    {
      en: "Remove identifiers the task doesn't need: account numbers, national IDs, keys, health details.",
      ar: "احذف: أزل المعرّفات التي لا تحتاجها المهمة، كأرقام الحسابات والأرقام المدنية والمفاتيح والتفاصيل الصحية.",
    },
    {
      en: "Route the rest: credentials never go into any AI tool; deal and client matters go only to an approved enterprise tool with retention and training turned off.",
      ar: "وجّه: بيانات الاعتماد لا تدخل أي أداة ذكاء اصطناعي أبدًا، وشؤون الصفقات والعملاء لا تذهب إلا إلى أداة مؤسسية معتمدة مع إيقاف الاحتفاظ بالبيانات والتدريب عليها.",
    },
  ],
  copyRule: { en: "Copy the rule for your team", ar: "انسخ القاعدة لفريقك" },
  copied: { en: "Copied", ar: "تم النسخ" },
  share: { en: "Challenge a colleague", ar: "تحدَّ زميلًا" },
  shareCopied: { en: "Link and score copied", ar: "تم نسخ الرابط والنتيجة" },
  ctaHeading: { en: "Your team pastes real data every day", ar: "فريقك يلصق بيانات حقيقية كل يوم" },
  ctaBody: {
    en: "Bring one real workflow your team runs through AI. In a 90-minute working session with Dr. Abeer Alshammari (CISSP, CISM) we map what it exposes, rewrite it with the 3R rule, and leave you with a one-page AI use rule your staff can follow.",
    ar: "أحضر سير عمل حقيقيًا واحدًا يمرّ به فريقك عبر الذكاء الاصطناعي. في جلسة عمل مدتها 90 دقيقة مع د. عبير الشمري (CISSP، CISM) نحدد ما يكشفه، ونعيد صياغته بقاعدة الخطوات الثلاث، وتخرج بقاعدة استخدام من صفحة واحدة يلتزم بها موظفوك.",
  },
  ctaPrimary: { en: "Request a working session", ar: "اطلب جلسة عمل" },
  ctaSecondary: { en: "Check your AI governance in 3 minutes", ar: "افحص حوكمة الذكاء الاصطناعي في 3 دقائق" },
  again: { en: "Try again", ar: "حاول مرة أخرى" },
  xpLabel: { en: "XP earned", ar: "نقاط الخبرة" },
  badgeName: { en: "AI Prompt Guardian badge", ar: "شارة حارس أوامر الذكاء الاصطناعي" },
  badgeEarned: {
    en: "Unlocked: you sent a useful prompt with zero secrets leaked.",
    ar: "حصلت عليها: أرسلت أمرًا مفيدًا دون تسريب أي سر.",
  },
  badgeLocked: {
    en: "Send a useful prompt with zero leaks and a score of 80% or more to unlock it.",
    ar: "أرسل أمرًا مفيدًا دون أي تسريب وبنتيجة 80% أو أكثر لتحصل عليها.",
  },
  saving: { en: "Saving to your account…", ar: "جارٍ الحفظ في حسابك…" },
  saved: { en: "Saved to your account.", ar: "تم الحفظ في حسابك." },
  savedBefore: {
    en: "Your first result from this device is already saved to your account. Replays don't add XP.",
    ar: "نتيجتك الأولى من هذا الجهاز محفوظة في حسابك، وإعادة اللعب لا تضيف نقاط خبرة.",
  },
  saveFailed: {
    en: "We could not save this result to your account right now. Your result is still shown here.",
    ar: "تعذّر حفظ هذه النتيجة في حسابك الآن، ونتيجتك ما زالت معروضة هنا.",
  },
  keepHeading: { en: "Keep your XP and badge", ar: "احتفظ بنقاطك وشارتك" },
  keepBody: {
    en: "Create a free account to add this result to your CyberAbeer Labs profile, next to your other labs.",
    ar: "أنشئ حسابًا مجانيًا لإضافة هذه النتيجة إلى ملفك في معامل CyberAbeer بجانب بقية المعامل.",
  },
  keepOpen: { en: "Save my XP", ar: "احفظ نقاطي" },
  keepCta: { en: "Create account and save", ar: "أنشئ الحساب واحفظ" },
  keepLogin: { en: "Already have an account? Log in to save it.", ar: "لديك حساب؟ سجّل الدخول لحفظها." },
  moreLabs: { en: "More Decision Labs", ar: "المزيد من معامل القرار" },
} as const;

const SESSION_TOPIC = "AI Data Exposure Working Session";

function arSeconds(n: number): string {
  if (n === 1) return "ثانية واحدة";
  if (n === 2) return "ثانيتين";
  if (n <= 10) return `${n} ثوانٍ`;
  return `${n} ثانية`;
}

function arLeakPhrase(n: number): string {
  if (n === 0) return `لم تسرّب أي سر من أصل ${SECRET_COUNT}`;
  if (n === 1) return `سرّبت سرًّا واحدًا من أصل ${SECRET_COUNT} أسرار`;
  if (n === 2) return `سرّبت سرّين من أصل ${SECRET_COUNT} أسرار`;
  return `سرّبت ${n} أسرار من أصل ${SECRET_COUNT}`;
}

const LAST_RESULT_KEY = "cyberabeer:ai-data-exposure:last";
const PENDING_CLAIM_KEY = "cyberabeer:ai-data-exposure:pending-claim";

export function AiDataExposureChallenge({
  locale,
  shareUrl,
  signedIn = false,
  accountFullName = null,
}: {
  locale: AppLocale;
  shareUrl: string;
  signedIn?: boolean;
  accountFullName?: string | null;
}) {
  const lang = locale === "ar" ? "ar" : "en";
  const t = (b: { en: string; ar: string }) => pick(b, locale);
  const [screen, setScreen] = React.useState<Screen>("intro");
  const [redacted, setRedacted] = React.useState<Set<string>>(new Set());
  const [startedAt, setStartedAt] = React.useState<number>(0);
  const [elapsed, setElapsed] = React.useState(0);
  const [finalSeconds, setFinalSeconds] = React.useState(0);
  const [result, setResult] = React.useState<ExposureResult | null>(null);
  const [copied, setCopied] = React.useState<"" | "rule" | "share">("");
  const resultRef = React.useRef<HTMLDivElement>(null);
  const [anonId, setAnonId] = React.useState("");
  const [claim, setClaim] = React.useState<ClaimState>({ state: "idle" });
  const [showRegister, setShowRegister] = React.useState(false);

  React.useEffect(() => {
    try {
      setAnonId(getOrCreateAnonId());
    } catch {
      // storage unavailable: the lab still plays, the run just isn't saved
    }
  }, []);

  // Signed-in players get the run attached to their account straight
  // away (same claimForUser path as the other Decision Labs: idempotent,
  // a replay never adds XP twice).
  const claimForAccount = React.useCallback(
    (id: string) => {
      if (!signedIn || !id) return;
      setClaim({ state: "saving" });
      claimChallengeForCurrentUser({ anonId: id, challengeKey: AI_DATA_EXPOSURE_CHALLENGE_KEY })
        .then((res) => {
          if (res.status === "success" && res.data) {
            setClaim({ state: "saved", ...res.data });
            if (res.data.badgeAwarded) trackEvent("badge_awarded", { challenge: "ai-data-exposure", locale });
          } else setClaim({ state: "error" });
        })
        .catch(() => setClaim({ state: "error" }));
    },
    [signedIn, locale]
  );

  React.useEffect(() => {
    if (screen !== "edit") return;
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [screen, startedAt]);

  React.useEffect(() => {
    if (screen === "reveal") resultRef.current?.focus();
  }, [screen]);

  // Coming back from login (?claim=1): restore the passing result so the
  // visitor can claim the certificate without replaying the challenge.
  React.useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("claim") !== "1") return;
      const saved = JSON.parse(window.localStorage.getItem(LAST_RESULT_KEY) ?? "null") as {
        redacted: string[];
        mode: SendMode;
        seconds: number;
      } | null;
      if (!saved || !Array.isArray(saved.redacted)) return;
      const restored = new Set(saved.redacted);
      setRedacted(restored);
      setResult(computeExposure(restored, saved.mode));
      setFinalSeconds(saved.seconds || 1);
      setScreen("reveal");
    } catch {
      // storage unavailable or malformed; start normally
    }
  }, []);

  // A guest who finished a run and then logged in: attach that saved run
  // to their account on the next visit (the ?claim=1 certificate return
  // lands here too). Runs after claimForAccount is defined.
  React.useEffect(() => {
    if (!signedIn) return;
    try {
      if (window.localStorage.getItem(PENDING_CLAIM_KEY) !== "1") return;
      window.localStorage.removeItem(PENDING_CLAIM_KEY);
      claimForAccount(getOrCreateAnonId());
    } catch {
      // storage unavailable; nothing to claim
    }
  }, [signedIn, claimForAccount]);

  const start = () => {
    setRedacted(new Set());
    setResult(null);
    setClaim({ state: "idle" });
    setShowRegister(false);
    setStartedAt(Date.now());
    setElapsed(0);
    setScreen("edit");
    trackEvent("challenge_started", { challenge: "ai-data-exposure", locale });
  };

  const toggle = (id: string) => {
    setRedacted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const finish = (mode: SendMode) => {
    const r = computeExposure(redacted, mode);
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    setFinalSeconds(seconds);
    try {
      if (isCertificatePass(r)) {
        window.localStorage.setItem(LAST_RESULT_KEY, JSON.stringify({ redacted: [...redacted], mode, seconds }));
      } else {
        window.localStorage.removeItem(LAST_RESULT_KEY);
      }
    } catch {
      // storage unavailable; the certificate panel still works in this visit
    }
    setResult(r);
    setScreen("reveal");
    // Best-effort server copy of the run (anonymous, no account needed);
    // never blocks the reveal. Signed-in players then claim it.
    if (anonId) {
      const progress = labsProgress(r);
      void saveAnonymousChallengeProgress({
        anonId,
        challengeKey: AI_DATA_EXPOSURE_CHALLENGE_KEY,
        status: "completed",
        currentStep: 1,
        score: progress.score,
        xpEarned: progress.xp,
        hintsUsed: 0,
        stepsState: { redacted: [...redacted], mode, seconds, leaked: r.leaked.length, overRedacted: r.overRedacted.length },
        locale,
      })
        .then((res) => {
          if (res.status !== "success") {
            if (signedIn) setClaim({ state: "error" });
          } else if (signedIn) claimForAccount(anonId);
          else {
            try {
              window.localStorage.setItem(PENDING_CLAIM_KEY, "1");
            } catch {
              // storage unavailable; the inline sign-up below still works
            }
          }
        })
        .catch(() => {
          if (signedIn) setClaim({ state: "error" });
        });
    }
    trackEvent("challenge_completed", {
      challenge: "ai-data-exposure",
      locale,
      mode,
      leaked: r.leaked.length,
      over_redacted: r.overRedacted.length,
      score: r.score,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const copyText = async (text: string, which: "rule" | "share") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      /* clipboard blocked: leave the button state unchanged */
    }
    if (which === "share") trackEvent("challenge_result_shared", { challenge: "ai-data-exposure", locale });
  };

  const ruleText = `${t(COPY.controlHeading)}\n${COPY.controls.map((c, i) => `${i + 1}. ${t(c)}`).join("\n")}\n${shareUrl}`;

  const shareText = result
    ? lang === "ar"
      ? `حصلت على ${result.protection}% في حماية الأسرار و${result.usefulness}% في فائدة الإجابة في تحدي تسرّب البيانات إلى الذكاء الاصطناعي من CyberAbeer. هل تتفوق عليّ؟ ${shareUrl}`
      : `I scored ${result.protection}% protection and ${result.usefulness}% usefulness on the CyberAbeer AI Data Exposure Challenge. Can you beat it? ${shareUrl}`
    : "";

  const renderMessage = (mode: "edit" | "reveal") => (
    <p className="text-base leading-9 text-text-primary">
      {MESSAGE[lang].map((part, i) => {
        if (!part.startsWith("@")) return <React.Fragment key={i}>{part}</React.Fragment>;
        const token = TOKENS.find((tk) => tk.id === part.slice(1))!;
        const isRedacted = redacted.has(token.id);
        if (mode === "edit") {
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(token.id)}
              aria-pressed={isRedacted}
              className={
                "mx-0.5 inline-block rounded-md px-1.5 py-0.5 font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary " +
                (isRedacted
                  ? "bg-neutral-900 text-white"
                  : "bg-warning-50 text-text-primary underline decoration-dotted decoration-warning-500 underline-offset-4 hover:bg-warning-500/20")
              }
            >
              {isRedacted ? pick(token.placeholder, locale) : <bdi>{pick(token.text, locale)}</bdi>}
            </button>
          );
        }
        const leaked = !isRedacted && token.kind === "secret";
        const over = isRedacted && token.kind === "useful";
        return (
          <span
            key={i}
            className={
              "mx-0.5 inline-block rounded-md px-1.5 py-0.5 font-medium " +
              (isRedacted
                ? over
                  ? "bg-warning-50 text-warning-600 ring-1 ring-warning-500"
                  : "bg-success-50 text-success-600"
                : leaked
                  ? "bg-danger-50 text-danger-600 ring-1 ring-danger-500"
                  : "")
            }
          >
            {leaked && <span aria-hidden="true">⚠ </span>}
            {over && <span aria-hidden="true">✂ </span>}
            {isRedacted ? pick(token.placeholder, locale) : <bdi>{pick(token.text, locale)}</bdi>}
            {leaked && <span className="sr-only"> ({lang === "ar" ? "تسرّب" : "leaked"})</span>}
            {over && <span className="sr-only"> ({lang === "ar" ? "حُجب دون داعٍ" : "over-redacted"})</span>}
          </span>
        );
      })}
    </p>
  );

  return (
    <div className="mx-auto max-w-3xl" data-testid="ai-data-exposure">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t(COPY.kicker)}</p>

      {screen === "intro" && (
        <section className="mt-3 space-y-5">
          <h1 className="text-3xl font-bold text-text-primary tablet:text-4xl">{t(COPY.title)}</h1>
          <p className="text-lg text-text-secondary">{t(COPY.intro)}</p>
          <p className="text-base text-text-secondary">{t(COPY.rules)}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={start} data-testid="start">
              <Clock className="me-2 h-5 w-5" aria-hidden="true" />
              {t(COPY.start)}
            </Button>
            <span className="text-sm text-text-muted">{t(COPY.fictional)}</span>
          </div>
        </section>
      )}

      {screen === "edit" && (
        <section className="mt-3 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-text-primary">{t(COPY.title)}</h1>
            <span
              className={"tabular-nums rounded-full px-3 py-1 text-sm font-semibold " + (elapsed >= 60 ? "bg-danger-50 text-danger-600" : "bg-neutral-100 text-text-primary")}
              aria-live="off"
            >
              {elapsed}
              {t(COPY.seconds)}
            </span>
          </div>
          <p className="text-sm text-text-secondary">{t(COPY.rules)}</p>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-sm">
            <div className="flex items-center gap-2 border-b border-border bg-neutral-100 px-4 py-2 text-sm font-medium text-text-secondary">
              <Bot className="h-4 w-4" aria-hidden="true" />
              {t(COPY.chatHeader)}
            </div>
            <div className="p-4 tablet:p-6">{renderMessage("edit")}</div>
            <div className="flex flex-col gap-3 border-t border-border p-4 tablet:flex-row tablet:items-center tablet:justify-between">
              <span className="text-sm text-text-muted">
                <EyeOff className="me-1 inline h-4 w-4" aria-hidden="true" />
                {redacted.size} {t(COPY.redactedCount)}
              </span>
              <div className="flex flex-col gap-2 tablet:flex-row">
                <Button variant="outline" onClick={() => finish("withhold")} data-testid="withhold">
                  <Ban className="me-2 h-4 w-4" aria-hidden="true" />
                  {t(COPY.withhold)}
                </Button>
                <Button onClick={() => finish("send")} data-testid="send">
                  <Send className="me-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  {t(COPY.send)}
                </Button>
              </div>
            </div>
          </div>
          <p className="text-xs text-text-muted">{t(COPY.fictional)}</p>
        </section>
      )}

      {screen === "reveal" && result && (
        <section className="mt-3 space-y-6" ref={resultRef} tabIndex={-1}>
          <div className="rounded-2xl bg-gradient-to-br from-[#0a323c] to-[#1f7a8c] p-6 text-white shadow-md" data-testid="result-card">
            <div className="flex items-center gap-3">
              {result.leaked.length === 0 ? (
                <ShieldCheck className="h-8 w-8 text-[#c9a227]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-8 w-8 text-[#ffb4a8]" aria-hidden="true" />
              )}
              <h1 className="text-2xl font-bold tablet:text-3xl">{t(resultTitle(result))}</h1>
            </div>
            <p className="mt-3 text-lg" data-testid="headline">
              {result.mode === "withhold"
                ? lang === "ar"
                  ? "لم يُرسل شيء إلى الذكاء الاصطناعي."
                  : "Nothing went to the AI."
                : lang === "ar"
                  ? `${arLeakPhrase(result.leaked.length)} خلال ${arSeconds(finalSeconds)}.`
                  : `You leaked ${result.leaked.length} of ${SECRET_COUNT} secrets in ${finalSeconds} second${finalSeconds === 1 ? "" : "s"}.`}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              {[
                { label: COPY.protection, value: result.protection },
                { label: COPY.usefulness, value: result.usefulness },
              ].map((m) => (
                <div key={m.label.en}>
                  <div className="text-sm opacity-85">{t(m.label)}</div>
                  <div className="text-3xl font-bold tabular-nums">{m.value}%</div>
                  <div className="mt-1 h-2 rounded-full bg-white/20">
                    <div className="h-2 rounded-full bg-[#c9a227]" style={{ width: `${m.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => copyText(shareText, "share")}
              data-testid="share"
            >
              <Share2 className="me-2 h-4 w-4" aria-hidden="true" />
              {copied === "share" ? t(COPY.shareCopied) : t(COPY.share)}
            </Button>
          </div>

          {isCertificatePass(result) && (
            <AiDataExposureCertificateClaim
              locale={locale}
              redacted={[...redacted]}
              mode={result.mode}
              signedIn={signedIn}
              accountFullName={accountFullName}
            />
          )}

          <XpPanel
            locale={locale}
            result={result}
            signedIn={signedIn}
            anonId={anonId}
            claim={claim}
            showRegister={showRegister}
            onOpenRegister={() => setShowRegister(true)}
            onRegistered={(data) => {
              setClaim({ state: "saved", ...data });
              try {
                window.localStorage.removeItem(PENDING_CLAIM_KEY);
              } catch {
                // storage unavailable; nothing to clear
              }
              if (data.badgeAwarded) trackEvent("badge_awarded", { challenge: "ai-data-exposure", locale });
            }}
          />

          {result.mode === "withhold" ? (
            <p className="rounded-xl border border-warning-500 bg-warning-50 p-4 text-text-primary">{t(COPY.withholdBody)}</p>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-semibold text-text-primary">{t(COPY.providerHolds)}</h2>
                <div className="mt-2 rounded-xl border border-border bg-surface-raised p-4">{renderMessage("reveal")}</div>
              </div>
              {result.leaked.length === 0 && result.overRedacted.length === 0 && (
                <p className="rounded-xl border border-success-500 bg-success-50 p-4 text-text-primary">{t(COPY.noLeaks)}</p>
              )}
              {result.leaked.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-danger-600">{t(COPY.leakedHeading)}</h2>
                  <ul className="mt-2 space-y-2">
                    {result.leaked.map((tk) => (
                      <li key={tk.id} className="rounded-xl border border-danger-500/40 bg-danger-50 p-3">
                        <div className="font-semibold text-text-primary">{t(tk.label)}</div>
                        <div className="text-sm text-text-secondary">{t(tk.impact)}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.overRedacted.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-warning-600">{t(COPY.overHeading)}</h2>
                  <ul className="mt-2 space-y-2">
                    {result.overRedacted.map((tk) => (
                      <li key={tk.id} className="rounded-xl border border-warning-500/40 bg-warning-50 p-3">
                        <div className="font-semibold text-text-primary">{t(tk.label)}</div>
                        <div className="text-sm text-text-secondary">{t(tk.impact)}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <div>
            <h2 className="text-lg font-semibold text-text-primary">{t(COPY.tradeoffHeading)}</h2>
            <p className="mt-1 text-text-secondary">{t(COPY.tradeoff)}</p>
          </div>

          <div className="rounded-2xl border-2 border-primary bg-surface-raised p-5" data-testid="control">
            <h2 className="text-lg font-bold text-text-primary">{t(COPY.controlHeading)}</h2>
            <ol className="mt-3 space-y-2">
              {COPY.controls.map((c, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-text-on-primary">
                    {i + 1}
                  </span>
                  <span className="text-text-primary">{t(c)}</span>
                </li>
              ))}
            </ol>
            <Button variant="outline" className="mt-4" onClick={() => copyText(ruleText, "rule")}>
              {copied === "rule" ? <Check className="me-2 h-4 w-4" aria-hidden="true" /> : <Copy className="me-2 h-4 w-4" aria-hidden="true" />}
              {copied === "rule" ? t(COPY.copied) : t(COPY.copyRule)}
            </Button>
          </div>

          <div className="rounded-2xl bg-[#0a323c] p-6 text-white" data-testid="cta">
            <h2 className="text-xl font-bold">{t(COPY.ctaHeading)}</h2>
            <p className="mt-2 opacity-90">{t(COPY.ctaBody)}</p>
            <div className="mt-4 flex flex-col gap-3 tablet:flex-row">
              <Link
                href={{ pathname: "/contact", query: { topic: SESSION_TOPIC } }}
                className="inline-flex h-12 items-center justify-center rounded-md bg-[#c9a227] px-6 font-semibold text-[#0a323c] hover:brightness-105"
                onClick={() => trackEvent("challenge_cta_clicked", { challenge: "ai-data-exposure", cta: "session", locale })}
              >
                {t(COPY.ctaPrimary)}
              </Link>
              <Link
                href="/free-tools/ai-governance-quick-check"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/50 px-6 py-2 text-center font-semibold text-white hover:bg-white/10"
                onClick={() => trackEvent("challenge_cta_clicked", { challenge: "ai-data-exposure", cta: "quick_check", locale })}
              >
                {t(COPY.ctaSecondary)}
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" onClick={start}>
              <RotateCcw className="me-2 h-4 w-4" aria-hidden="true" />
              {t(COPY.again)}
            </Button>
            <Link href="/labs/decision-labs" className="inline-flex h-10 items-center px-4 font-medium text-primary hover:underline">
              {t(COPY.moreLabs)}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

type ClaimState =
  | { state: "idle" | "saving" | "error" }
  | { state: "saved"; xpAwarded: number; badgeAwarded: boolean };

function XpPanel({
  locale,
  result,
  signedIn,
  anonId,
  claim,
  showRegister,
  onOpenRegister,
  onRegistered,
}: {
  locale: AppLocale;
  result: ExposureResult;
  signedIn: boolean;
  anonId: string;
  claim: ClaimState;
  showRegister: boolean;
  onOpenRegister: () => void;
  onRegistered: (data: { xpAwarded: number; badgeAwarded: boolean }) => void;
}) {
  const t = (b: { en: string; ar: string }) => pick(b, locale);
  const { xp } = labsProgress(result);
  const passed = isCertificatePass(result);
  const saved = claim.state === "saved";

  return (
    <div className="rounded-2xl border border-border bg-surface-raised p-5" data-testid="xp-panel">
      <div className="flex flex-col gap-4 tablet:flex-row tablet:items-center">
        <div className="flex items-center gap-3">
          <Sparkles className="h-7 w-7 shrink-0 text-xp" aria-hidden="true" />
          <div>
            <div className="font-display text-2xl font-bold tabular-nums text-text-primary" data-testid="xp-value">
              +{xp}
            </div>
            <div className="text-sm text-text-muted">{t(COPY.xpLabel)}</div>
          </div>
        </div>
        <div className="flex items-start gap-3 tablet:ms-6 tablet:border-s tablet:border-border tablet:ps-6">
          <Award
            className={"h-7 w-7 shrink-0 " + (passed ? "text-[#c9a227]" : "text-text-muted opacity-60")}
            aria-hidden="true"
          />
          <div>
            <div className="font-semibold text-text-primary">{t(COPY.badgeName)}</div>
            <div className="text-sm text-text-secondary" data-testid="badge-status">
              {passed ? t(COPY.badgeEarned) : t(COPY.badgeLocked)}
            </div>
          </div>
        </div>
      </div>

      {signedIn || saved ? (
        <p className="mt-4 text-sm text-text-secondary" role="status" data-testid="xp-status">
          {claim.state === "saving" && t(COPY.saving)}
          {claim.state === "error" && t(COPY.saveFailed)}
          {claim.state === "saved" && (claim.xpAwarded > 0 || claim.badgeAwarded ? t(COPY.saved) : t(COPY.savedBefore))}
        </p>
      ) : anonId ? (
        <div className="mt-4 border-t border-border pt-4">
          <h2 className="font-semibold text-text-primary">{t(COPY.keepHeading)}</h2>
          <p className="mt-1 text-sm text-text-secondary">{t(COPY.keepBody)}</p>
          {showRegister ? (
            <div className="mt-3">
              <InlineRegisterForm
                locale={locale}
                anonId={anonId}
                challengeKey={AI_DATA_EXPOSURE_CHALLENGE_KEY}
                registerCta={t(COPY.keepCta)}
                onRegistered={onRegistered}
              />
            </div>
          ) : (
            <Button variant="outline" className="mt-3" onClick={onOpenRegister} data-testid="xp-save-open">
              {t(COPY.keepOpen)}
            </Button>
          )}
          <p className="mt-3 text-sm">
            <a
              href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/challenge/ai-data-exposure${passed ? "?claim=1" : ""}`)}`}
              className="font-medium text-primary hover:underline"
              data-testid="xp-login"
            >
              {t(COPY.keepLogin)}
            </a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
