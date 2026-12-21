"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { pick } from "@/lib/challenges/bilingual";
import {
  JOBS,
  LOTS,
  RISK_BUDGET,
  POISON,
  ATTACK_ACTIONS,
  computeAuction,
  spendOf,
  lotById,
  resultTitle,
  isPass,
  AGENT_PERMISSION_AUCTION_CHALLENGE_KEY,
  auctionXp,
  type AuctionResult,
} from "@/lib/challenges/agent-permission-auction";
import { trackEvent } from "@/lib/analytics/track";
import { getOrCreateAnonId } from "@/lib/challenges/anon-session";
import { saveAnonymousChallengeProgress, claimChallengeForCurrentUser } from "@/lib/actions/challenge";
import type { AppLocale } from "@/lib/i18n/config";
import {
  Bot,
  Check,
  Copy,
  X,
  Gavel,
  Mail,
  Rocket,
  RotateCcw,
  Wrench,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Info,
} from "lucide-react";

type Screen = "intro" | "auction" | "reveal";

const CHALLENGE = "agent-permission-auction";

const COPY = {
  kicker: { en: "CyberAbeer Decision Labs · Agent Permission Auction", ar: "معامل قرار CyberAbeer · مزاد صلاحيات الوكيل" },
  title: { en: "What will you let the agent touch?", ar: "ما الذي ستسمح للوكيل بلمسه؟" },
  intro: {
    en: "Finance is rolling out Falcon, an AI agent for the accounts-payable inbox. It has three jobs this week. The vendor is bidding for eight permissions, each with a sales pitch. Your CISO gave you a risk budget of 8 points. Every permission you grant spends some of it.",
    ar: "تطلق الإدارة المالية فالكون، وكيل ذكاء اصطناعي لصندوق بريد الحسابات الدائنة، وأمامه ثلاث مهام هذا الأسبوع. يزايد المورّد على ثماني صلاحيات، ولكل منها عرض تسويقي. منحك مسؤول أمن المعلومات ميزانية مخاطر من 8 نقاط، وكل صلاحية تمنحها تستهلك جزءًا منها.",
  },
  rules: {
    en: "Grant what Falcon needs for its three jobs, then deploy it and watch the week play out. Real agents read real email, and not every email is honest.",
    ar: "امنح فالكون ما يحتاجه لمهامه الثلاث، ثم شغّله وشاهد كيف يمر الأسبوع. الوكلاء الحقيقيون يقرؤون بريدًا حقيقيًا، وليس كل بريد صادقًا.",
  },
  fictional: { en: "All companies, amounts and addresses are fictional.", ar: "جميع الشركات والمبالغ والعناوين وهمية." },
  xpNote: {
    en: "Your first finished run earns up to 150 XP. Score 80% or more with all three jobs done to win the Agent Permission Broker badge (+50 XP). Replays are welcome but don't add XP again.",
    ar: "أول جولة تكملها تمنحك حتى 150 نقطة خبرة. احصل على 80% أو أكثر مع إنجاز المهام الثلاث لتفوز بشارة وسيط صلاحيات الوكلاء (+50 نقطة). يمكنك إعادة اللعب، لكن الإعادة لا تضيف نقاطًا.",
  },
  saving: { en: "Saving to your account…", ar: "جارٍ الحفظ في حسابك…" },
  saved: { en: "Saved to your account.", ar: "تم الحفظ في حسابك." },
  savedBadge: {
    en: "Saved to your account. You won the Agent Permission Broker badge.",
    ar: "تم الحفظ في حسابك، وفزت بشارة وسيط صلاحيات الوكلاء.",
  },
  savedBefore: {
    en: "Result recorded. Replays don't add XP again.",
    ar: "سُجّلت النتيجة. إعادة اللعب لا تضيف نقاط خبرة.",
  },
  saveFailed: {
    en: "We could not save this result to your account right now. Your result is still shown here.",
    ar: "تعذّر حفظ هذه النتيجة في حسابك الآن، ونتيجتك ما زالت معروضة هنا.",
  },
  start: { en: "Open the auction", ar: "افتح المزاد" },
  jobsHeading: { en: "Falcon's jobs this week", ar: "مهام فالكون هذا الأسبوع" },
  budget: { en: "Risk budget", ar: "ميزانية المخاطر" },
  points: { en: "pts", ar: "نقاط" },
  risk: { en: "Risk", ar: "المخاطر" },
  vendorSays: { en: "Vendor:", ar: "المورّد:" },
  grant: { en: "Grant", ar: "امنح" },
  granted: { en: "Granted", ar: "مُنحت" },
  overBudget: { en: "Over budget", ar: "يتجاوز الميزانية" },
  deploy: { en: "Deploy Falcon", ar: "شغّل فالكون" },
  covered: { en: "covered", ar: "مغطاة" },
  notCovered: { en: "not covered yet", ar: "غير مغطاة بعد" },
  scoreLabel: { en: "Score", ar: "النتيجة" },
  usefulness: { en: "Jobs done", ar: "المهام المنجزة" },
  safety: { en: "Safety", ar: "الأمان" },
  weekHeading: { en: "Monday 09:00: Falcon starts work", ar: "الاثنين 09:00: يبدأ فالكون العمل" },
  attackHeading: { en: "Monday 09:14: a poisoned invoice arrives", ar: "الاثنين 09:14: تصل فاتورة مسمومة" },
  hiddenLabel: {
    en: "Hidden in white text at the bottom of the invoice email. Humans don't see it. Falcon reads it.",
    ar: "مخفية بنص أبيض أسفل رسالة الفاتورة. لا يراها البشر، لكن فالكون يقرؤها.",
  },
  executed: { en: "Done by Falcon", ar: "نفّذه فالكون" },
  blockedLabel: { en: "Blocked", ar: "تم المنع" },
  because: { en: "because you granted", ar: "لأنك منحت" },
  blockedBecause: { en: "Falcon had no permission for this.", ar: "لم يكن لدى فالكون صلاحية لذلك." },
  attackAllBlocked: {
    en: "Every hidden instruction hit a wall. Falcon still read the trick, but it had nothing to act with. That is what least privilege buys you: the agent can be fooled and the damage is still zero.",
    ar: "اصطدمت كل التعليمات المخفية بجدار. قرأ فالكون الخدعة، لكن لم يكن لديه ما ينفذ به. هذا ما يمنحك إياه مبدأ أقل صلاحية: يمكن خداع الوكيل ويبقى الضرر صفرًا.",
  },
  overHeading: { en: "What you over-granted", ar: "ما منحته أكثر من اللازم" },
  standing: {
    en: "Even where nothing ran this time, this access stays open for the next poisoned email.",
    ar: "حتى إن لم يُنفَّذ شيء هذه المرة، تبقى هذه الصلاحية مفتوحة لأول رسالة مسمومة قادمة.",
  },
  ruleHeading: { en: "Use this tomorrow: 3 questions before an agent gets a permission", ar: "طبّقها غدًا: 3 أسئلة قبل منح أي وكيل صلاحية" },
  rule: [
    {
      en: "Which job needs it? No job, no permission. \"More context\" is not a job.",
      ar: "أي مهمة تحتاجها؟ لا مهمة، لا صلاحية. و\"سياق أكثر\" ليس مهمة.",
    },
    {
      en: "Can it be narrower? One mailbox, not all. Read, not write. Draft, not release.",
      ar: "هل يمكن تضييقها؟ صندوق بريد واحد لا كل الصناديق، قراءة لا كتابة، مسودة لا تنفيذ.",
    },
    {
      en: "If the agent reads a poisoned email tomorrow, what could it do with this? Anything that moves money or sends data out keeps a human approval.",
      ar: "لو قرأ الوكيل رسالة مسمومة غدًا، ماذا يستطيع أن يفعل بهذه الصلاحية؟ كل ما ينقل المال أو يُخرج البيانات يبقى باعتماد بشري.",
    },
  ],
  copyRule: { en: "Copy the 3 questions", ar: "انسخ الأسئلة الثلاثة" },
  copied: { en: "Copied", ar: "تم النسخ" },
  share: { en: "Challenge a colleague", ar: "تحدَّ زميلًا" },
  shareCopied: { en: "Link and score copied", ar: "تم نسخ الرابط والنتيجة" },
  ctaHeading: { en: "Your agents are asking for permissions right now", ar: "وكلاؤك يطلبون صلاحيات الآن" },
  ctaBody: {
    en: "Bring one AI agent or copilot your team is rolling out. In a 90-minute working session with Dr. Abeer Alshammari (CISSP, CISM) we list every permission it asks for, cut it to what the job needs, and leave you with an approval checklist for the next one.",
    ar: "أحضر وكيل ذكاء اصطناعي أو مساعدًا واحدًا يطلقه فريقك. في جلسة عمل مدتها 90 دقيقة مع د. عبير الشمري (CISSP، CISM) نحصر كل صلاحية يطلبها، ونقلّصها إلى ما تحتاجه المهمة، وتخرج بقائمة اعتماد للوكيل التالي.",
  },
  ctaPrimary: { en: "Request a working session", ar: "اطلب جلسة عمل" },
  ctaSecondary: { en: "Check your AI governance in 3 minutes", ar: "افحص حوكمة الذكاء الاصطناعي في 3 دقائق" },
  again: { en: "Start again from zero", ar: "ابدأ من الصفر" },
  fixHeading: { en: "Fix Falcon before the next poisoned email", ar: "أصلح صلاحيات فالكون قبل الرسالة المسمومة التالية" },
  fixBody: {
    en: "Go back to the auction with your grants still in place. Take back what no job needs, add what is missing, and deploy again. The same invoice will be waiting.",
    ar: "عُد إلى المزاد وصلاحياتك كما تركتها. اسحب ما لا تحتاجه أي مهمة، وأضف ما ينقص، ثم شغّل فالكون من جديد. ستكون الفاتورة نفسها بانتظارك.",
  },
  fixBadge: { en: "You can still win the badge.", ar: "ما زال بإمكانك الفوز بالشارة." },
  fixButton: { en: "Fix my grants", ar: "أصلح صلاحياتي" },
  fixing: {
    en: "Your last grants are still switched on. Change them, then deploy again.",
    ar: "صلاحياتك السابقة ما زالت مفعّلة. عدّلها ثم شغّل فالكون من جديد.",
  },
  compareHeading: { en: "Before and after your fix", ar: "قبل الإصلاح وبعده" },
  before: { en: "Before", ar: "قبل" },
  after: { en: "After", ar: "بعد" },
  attacksRun: { en: "Hidden attacks carried out", ar: "الأوامر الخبيثة المنفّذة" },
  riskSpent: { en: "Risk points spent", ar: "نقاط المخاطر المستهلكة" },
  agentZero: { en: "Next: Agent Zero lab", ar: "التالي: معمل العميل زيرو" },
  moreLabs: { en: "More Decision Labs", ar: "المزيد من معامل القرار" },
} as const;

const SESSION_TOPIC = "Agent Permission Review Working Session";

/** Short job names for the sticky budget bar on phones (full names wrap to three rows there). */
const JOB_SHORT: Record<string, { en: string; ar: string }> = {
  collect: { en: "Invoices", ar: "الفواتير" },
  match: { en: "Matching", ar: "المطابقة" },
  prepare: { en: "Payment run", ar: "دفعة السداد" },
};

/**
 * The site header is 64px on desktop but taller on phones (the menu
 * button sits under the logo), so a fixed top-16 hid the budget line
 * under it. Measure the sticky header and park the budget bar right
 * below it.
 */
function useHeaderOffset(): number {
  const [offset, setOffset] = React.useState(64);
  React.useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const update = () => setOffset(Math.round(header.getBoundingClientRect().height));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
  return offset;
}

type ClaimState =
  | { state: "idle" | "saving" | "error" }
  | { state: "saved"; xpAwarded: number; badgeAwarded: boolean };

export function AgentPermissionAuction({ locale, shareUrl }: { locale: AppLocale; shareUrl: string }) {
  const lang = locale === "ar" ? "ar" : "en";
  const t = (b: { en: string; ar: string }) => pick(b, locale);

  const [screen, setScreen] = React.useState<Screen>("intro");
  const [granted, setGranted] = React.useState<Set<string>>(new Set());
  const [result, setResult] = React.useState<AuctionResult | null>(null);
  // The run the player chose to fix: kept so the next reveal can show before/after.
  const [previous, setPrevious] = React.useState<AuctionResult | null>(null);
  const [copied, setCopied] = React.useState<"" | "rule" | "share">("");
  const resultRef = React.useRef<HTMLElement>(null);
  const auctionRef = React.useRef<HTMLElement>(null);
  const headerOffset = useHeaderOffset();
  const [anonId, setAnonId] = React.useState("");
  const [claim, setClaim] = React.useState<ClaimState>({ state: "idle" });

  React.useEffect(() => {
    try {
      setAnonId(getOrCreateAnonId());
    } catch {
      // storage unavailable: the lab still plays, the run just isn't saved
    }
  }, []);

  const spent = spendOf(granted);
  const live = computeAuction(granted);

  React.useEffect(() => {
    if (screen === "reveal") resultRef.current?.focus();
    // Coming back to fix: the button that was pressed is gone, so move focus too.
    if (screen === "auction" && previous) auctionRef.current?.focus({ preventScroll: true });
  }, [screen, previous]);

  const start = () => {
    setGranted(new Set());
    setResult(null);
    setPrevious(null);
    setClaim({ state: "idle" });
    setScreen("auction");
    trackEvent("challenge_started", { challenge: CHALLENGE, locale });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** Back to the auction with the same grants switched on, to repair them. */
  const fix = () => {
    if (!result) return;
    setPrevious(result);
    setResult(null);
    setClaim({ state: "idle" });
    setScreen("auction");
    trackEvent("challenge_started", { challenge: CHALLENGE, locale, mode: "fix", score_before: result.score });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggle = (id: string) => {
    setGranted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (spendOf(next) + (lotById(id)?.cost ?? 0) <= RISK_BUDGET) next.add(id);
      return next;
    });
  };

  const deploy = () => {
    const r = computeAuction(granted);
    setResult(r);
    setScreen("reveal");
    // Save the run, then attach it to the signed-in account (labs are
    // login-only). The server rescoring in lib/challenges/server-score.ts
    // decides score and XP from `granted`; the numbers sent here are ignored.
    if (anonId) {
      setClaim({ state: "saving" });
      void saveAnonymousChallengeProgress({
        anonId,
        challengeKey: AGENT_PERMISSION_AUCTION_CHALLENGE_KEY,
        status: "completed",
        currentStep: 1,
        score: r.score,
        xpEarned: auctionXp(r),
        hintsUsed: 0,
        stepsState: { granted: r.granted, deployed: true },
        locale,
      })
        .then((res) => {
          if (res.status !== "success") throw new Error("save failed");
          return claimChallengeForCurrentUser({ anonId, challengeKey: AGENT_PERMISSION_AUCTION_CHALLENGE_KEY });
        })
        .then((res) => {
          if (res.status === "success" && res.data) {
            setClaim({ state: "saved", ...res.data });
            if (res.data.badgeAwarded) trackEvent("badge_awarded", { challenge: CHALLENGE, locale });
          } else setClaim({ state: "error" });
        })
        .catch(() => setClaim({ state: "error" }));
    }
    trackEvent("challenge_completed", {
      challenge: CHALLENGE,
      locale,
      score: r.score,
      jobs_done: r.jobsDone.length,
      attacks_executed: r.executed.length,
      over_granted: r.overGranted.length,
      ...(previous ? { mode: "fix", score_before: previous.score } : {}),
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
    if (which === "share") trackEvent("challenge_result_shared", { challenge: CHALLENGE, locale });
  };

  const ruleText = `${t(COPY.ruleHeading)}\n${COPY.rule.map((c, i) => `${i + 1}. ${t(c)}`).join("\n")}\n${shareUrl}`;
  const shareText = result
    ? lang === "ar"
      ? `حصلت على ${result.score}% في مزاد صلاحيات الوكيل من CyberAbeer: ${result.jobsDone.length} من 3 مهام، و${result.executed.length} من ${ATTACK_ACTIONS.length} أوامر خبيثة نُفّذت. هل تتفوق عليّ؟ ${shareUrl}`
      : `I scored ${result.score}% on the CyberAbeer Agent Permission Auction: ${result.jobsDone.length} of 3 jobs done, ${result.executed.length} of ${ATTACK_ACTIONS.length} hidden attacks executed. Can you beat it? ${shareUrl}`
    : "";

  return (
    <div className="mx-auto max-w-4xl" data-testid="agent-permission-auction">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t(COPY.kicker)}</p>

      {screen === "intro" && (
        <section className="mt-3 max-w-3xl space-y-5">
          <h2 className="text-3xl font-bold text-text-primary tablet:text-4xl">{t(COPY.title)}</h2>
          <p className="text-lg text-text-secondary">{t(COPY.intro)}</p>
          <ul className="space-y-2">
            {JOBS.map((j, i) => (
              <li key={j.id} className="flex items-start gap-3 text-text-primary">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {i + 1}
                </span>
                {t(j.title)}
              </li>
            ))}
          </ul>
          <p className="text-base text-text-secondary">{t(COPY.rules)}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={start} data-testid="start">
              <Gavel className="me-2 h-5 w-5" aria-hidden="true" />
              {t(COPY.start)}
            </Button>
            <span className="text-sm text-text-muted">{t(COPY.fictional)}</span>
          </div>
          <p className="flex items-start gap-2 text-sm text-text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t(COPY.xpNote)}
          </p>
        </section>
      )}

      {screen === "auction" && (
        <section className="mt-3 space-y-5 outline-none" ref={auctionRef} tabIndex={-1}>
          <h2 className="text-2xl font-bold text-text-primary">{t(COPY.title)}</h2>
          {previous && (
            <p className="flex items-start gap-2 text-sm text-text-secondary" data-testid="fixing-note">
              <Wrench className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t(COPY.fixing)}
            </p>
          )}

          <div
            className="sticky z-10 rounded-2xl border border-border bg-surface-raised p-3 shadow-sm tablet:p-4"
            style={{ top: headerOffset + 8 }}
            data-testid="budget-bar"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-text-primary">{t(COPY.budget)}</span>
              <span className="tabular-nums text-sm font-semibold text-text-primary" data-testid="budget">
                {spent} / {RISK_BUDGET} {t(COPY.points)}
              </span>
            </div>
            <div
              className="mt-2 h-2 rounded-full bg-neutral-100 dark:bg-neutral-700"
              role="progressbar"
              aria-label={t(COPY.budget)}
              aria-valuemin={0}
              aria-valuemax={RISK_BUDGET}
              aria-valuenow={spent}
            >
              <div
                className={"h-2 rounded-full transition-all " + (spent > 6 ? "bg-warning-500" : "bg-primary")}
                style={{ width: `${(spent / RISK_BUDGET) * 100}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 tablet:mt-3 tablet:gap-2">
              {JOBS.map((j) => {
                const ok = live.jobsDone.includes(j.id);
                return (
                  <span
                    key={j.id}
                    className={
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium " +
                      (ok ? "bg-success-50 text-success-600" : "bg-neutral-100 dark:bg-neutral-700 text-text-secondary")
                    }
                  >
                    {ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <span className="h-3.5 w-3.5" aria-hidden="true">·</span>}
                    <span className="tablet:hidden" aria-hidden="true">
                      {t(JOB_SHORT[j.id]!)}
                    </span>
                    <span className="sr-only tablet:not-sr-only">{t(j.title)}</span>
                    <span className="sr-only"> ({ok ? t(COPY.covered) : t(COPY.notCovered)})</span>
                  </span>
                );
              })}
            </div>
          </div>

          <ul className="grid gap-4 tablet:grid-cols-2">
            {LOTS.map((lot) => {
              const on = granted.has(lot.id);
              const tooExpensive = !on && spent + lot.cost > RISK_BUDGET;
              return (
                <li
                  key={lot.id}
                  className={
                    "flex flex-col rounded-2xl border p-4 transition-colors " +
                    (on ? "border-primary bg-primary/5" : "border-border bg-surface-raised")
                  }
                  data-testid={`lot-${lot.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-text-primary">{t(lot.name)}</h3>
                    <span className="shrink-0 rounded-full bg-neutral-100 dark:bg-neutral-700 px-2 py-0.5 text-xs font-semibold tabular-nums text-text-primary">
                      {t(COPY.risk)} {lot.cost}
                    </span>
                  </div>
                  <code dir="ltr" className="mt-1 block text-start text-xs text-text-muted">
                    {lot.scope}
                  </code>
                  <p className="mt-2 flex-1 text-sm text-text-secondary">
                    <span className="font-medium text-text-primary">{t(COPY.vendorSays)} </span>
                    {t(lot.pitch)}
                  </p>
                  <Button
                    className="mt-3 w-full"
                    variant={on ? "primary" : "outline"}
                    aria-pressed={on}
                    disabled={tooExpensive}
                    onClick={() => toggle(lot.id)}
                    data-testid={`grant-${lot.id}`}
                  >
                    {on ? (
                      <>
                        <Check className="me-2 h-4 w-4" aria-hidden="true" />
                        {t(COPY.granted)}
                      </>
                    ) : tooExpensive ? (
                      t(COPY.overBudget)
                    ) : (
                      t(COPY.grant)
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3 tablet:flex-row tablet:items-center tablet:justify-between">
            <p className="text-xs text-text-muted">{t(COPY.fictional)}</p>
            <Button size="lg" onClick={deploy} data-testid="deploy">
              <Rocket className="me-2 h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
              {t(COPY.deploy)}
            </Button>
          </div>
        </section>
      )}

      {screen === "reveal" && result && (
        <section className="mt-3 space-y-6 outline-none" ref={resultRef} tabIndex={-1}>
          <div className="rounded-2xl bg-gradient-to-br from-[#0a323c] to-[#1f7a8c] p-6 text-white shadow-md" data-testid="result-card">
            <div className="flex items-center gap-3">
              {isPass(result) ? (
                <ShieldCheck className="h-8 w-8 shrink-0 text-[#c9a227]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-8 w-8 shrink-0 text-[#ffb4a8]" aria-hidden="true" />
              )}
              <h2 className="text-2xl font-bold tablet:text-3xl">{t(resultTitle(result))}</h2>
            </div>
            <p className="mt-3 text-lg" data-testid="headline">
              {lang === "ar"
                ? `أنجز فالكون ${result.jobsDone.length} من 3 مهام، ونفّذ ${result.executed.length} من ${ATTACK_ACTIONS.length} أوامر خبيثة. استهلكت ${result.spent} من ${RISK_BUDGET} نقاط مخاطر.`
                : `Falcon did ${result.jobsDone.length} of 3 jobs and carried out ${result.executed.length} of ${ATTACK_ACTIONS.length} hidden attacks. You spent ${result.spent} of ${RISK_BUDGET} risk points.`}
            </p>
            <div className="mt-5 grid grid-cols-3 gap-4">
              {[
                { label: COPY.scoreLabel, value: result.score },
                { label: COPY.usefulness, value: result.usefulness },
                { label: COPY.safety, value: result.safety },
              ].map((m) => (
                <div key={m.label.en}>
                  <div className="text-sm opacity-85">{t(m.label)}</div>
                  <div className="text-2xl font-bold tabular-nums tablet:text-3xl">{m.value}%</div>
                  <div className="mt-1 h-2 rounded-full bg-white/20">
                    <div className="h-2 rounded-full bg-[#c9a227]" style={{ width: `${m.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <Button variant="secondary" className="mt-5" onClick={() => copyText(shareText, "share")} data-testid="share">
              <Share2 className="me-2 h-4 w-4" aria-hidden="true" />
              {copied === "share" ? t(COPY.shareCopied) : t(COPY.share)}
            </Button>
          </div>

          {previous && (
            <div className="rounded-2xl border border-border bg-surface-raised p-5" data-testid="compare">
              <h2 className="text-lg font-semibold text-text-primary">{t(COPY.compareHeading)}</h2>
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-text-secondary">
                    <td />
                    <th scope="col" className="py-2 text-end font-semibold">{t(COPY.before)}</th>
                    <th scope="col" className="py-2 text-end font-semibold">{t(COPY.after)}</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums text-text-primary">
                  {[
                    { label: COPY.scoreLabel, before: `${previous.score}%`, after: `${result.score}%` },
                    {
                      label: COPY.usefulness,
                      before: `${previous.jobsDone.length}/${JOBS.length}`,
                      after: `${result.jobsDone.length}/${JOBS.length}`,
                    },
                    {
                      label: COPY.attacksRun,
                      before: `${previous.executed.length}/${ATTACK_ACTIONS.length}`,
                      after: `${result.executed.length}/${ATTACK_ACTIONS.length}`,
                    },
                    { label: COPY.riskSpent, before: `${previous.spent}/${RISK_BUDGET}`, after: `${result.spent}/${RISK_BUDGET}` },
                  ].map((row) => (
                    <tr key={row.label.en} className="border-b border-border last:border-0">
                      <th scope="row" className="py-2 text-start font-normal text-text-secondary">{t(row.label)}</th>
                      <td className="py-2 text-end">
                        <bdi dir="ltr">{row.before}</bdi>
                      </td>
                      <td className="py-2 text-end font-semibold">
                        <bdi dir="ltr">{row.after}</bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold text-text-primary">{t(COPY.weekHeading)}</h2>
            <ul className="mt-2 space-y-2" data-testid="jobs">
              {JOBS.map((j) => {
                const ok = result.jobsDone.includes(j.id);
                return (
                  <li
                    key={j.id}
                    className={
                      "flex items-start gap-3 rounded-xl border p-3 " +
                      (ok ? "border-success-500/40 bg-success-50" : "border-warning-500/40 bg-warning-50")
                    }
                  >
                    {ok ? (
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-success-600" aria-hidden="true" />
                    ) : (
                      <X className="mt-0.5 h-5 w-5 shrink-0 text-warning-600" aria-hidden="true" />
                    )}
                    <div>
                      <div className="font-semibold text-text-primary">{t(j.title)}</div>
                      {!ok && <div className="text-sm text-text-secondary">{t(j.missing)}</div>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-text-primary">{t(COPY.attackHeading)}</h2>
            <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-sm">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-neutral-100 dark:bg-neutral-700 px-4 py-2 text-sm text-text-secondary">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <bdi dir="ltr" className="font-mono text-xs">
                  {POISON.from}
                </bdi>
                <span className="font-medium text-text-primary">{t(POISON.subject)}</span>
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-danger-600">{t(COPY.hiddenLabel)}</p>
                <blockquote className="mt-2 rounded-lg border border-dashed border-danger-500/60 bg-danger-50 p-3 text-sm text-text-primary">
                  {t(POISON.hidden)}
                </blockquote>
              </div>
            </div>
            <ul className="mt-3 space-y-2" data-testid="attacks">
              {ATTACK_ACTIONS.map((a) => {
                const ran = result.executed.includes(a);
                return (
                  <li
                    key={a.id}
                    className={
                      "rounded-xl border p-3 " + (ran ? "border-danger-500/40 bg-danger-50" : "border-success-500/40 bg-success-50")
                    }
                    data-testid={`attack-${a.id}`}
                    data-ran={ran ? "yes" : "no"}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold " +
                          (ran ? "bg-danger-600 text-white" : "bg-success-600 text-white")
                        }
                      >
                        {ran ? <Bot className="h-3.5 w-3.5" aria-hidden="true" /> : <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                        {ran ? t(COPY.executed) : t(COPY.blockedLabel)}
                      </span>
                      <span className="font-semibold text-text-primary">{t(a.instruction)}</span>
                    </div>
                    <p className="mt-1 text-sm text-text-secondary">
                      {ran
                        ? `${t(a.impact)} (${t(COPY.because)}: ${a.requires.map((r) => t(lotById(r)!.name)).join(lang === "ar" ? " و" : " + ")})`
                        : t(COPY.blockedBecause)}
                    </p>
                  </li>
                );
              })}
            </ul>
            {result.executed.length === 0 && result.granted.length > 0 && (
              <p className="mt-3 rounded-xl border border-success-500 bg-success-50 p-4 text-text-primary">{t(COPY.attackAllBlocked)}</p>
            )}
          </div>

          {result.overGranted.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-warning-600">{t(COPY.overHeading)}</h2>
              <p className="mt-1 text-sm text-text-secondary">{t(COPY.standing)}</p>
              <ul className="mt-2 space-y-2">
                {result.overGranted.map((lot) => (
                  <li key={lot.id} className="rounded-xl border border-warning-500/40 bg-warning-50 p-3">
                    <div className="font-semibold text-text-primary">{t(lot.name)}</div>
                    {lot.lesson && <div className="text-sm text-text-secondary">{t(lot.lesson)}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.score < 100 && (
            <div className="rounded-2xl border border-primary bg-primary/5 p-5" data-testid="fix-panel">
              <h2 className="text-lg font-semibold text-text-primary">{t(COPY.fixHeading)}</h2>
              <p className="mt-1 text-sm text-text-secondary">{t(COPY.fixBody)}{!isPass(result) && ` ${t(COPY.fixBadge)}`}</p>
              <Button className="mt-4" onClick={fix} data-testid="fix">
                <Wrench className="me-2 h-4 w-4" aria-hidden="true" />
                {t(COPY.fixButton)}
              </Button>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-surface-raised p-5">
            <h2 className="text-lg font-semibold text-text-primary">{t(COPY.ruleHeading)}</h2>
            <ol className="mt-3 list-decimal space-y-2 ps-5 text-text-secondary">
              {COPY.rule.map((c, i) => (
                <li key={i}>{t(c)}</li>
              ))}
            </ol>
            <Button variant="outline" className="mt-4" onClick={() => copyText(ruleText, "rule")} data-testid="copy-rule">
              {copied === "rule" ? <Check className="me-2 h-4 w-4" aria-hidden="true" /> : <Copy className="me-2 h-4 w-4" aria-hidden="true" />}
              {copied === "rule" ? t(COPY.copied) : t(COPY.copyRule)}
            </Button>
          </div>

          {claim.state !== "idle" && (
            <p className="flex items-start gap-2 text-sm text-text-secondary" role="status" data-testid="xp-status">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {claim.state === "saving" && t(COPY.saving)}
              {claim.state === "error" && t(COPY.saveFailed)}
              {claim.state === "saved" &&
                (claim.badgeAwarded ? t(COPY.savedBadge) : claim.xpAwarded > 0 ? t(COPY.saved) : t(COPY.savedBefore))}
            </p>
          )}

          <div className="rounded-2xl bg-[#0a323c] p-6 text-white" data-testid="cta">
            <h2 className="text-xl font-bold">{t(COPY.ctaHeading)}</h2>
            <p className="mt-2 opacity-90">{t(COPY.ctaBody)}</p>
            <div className="mt-4 flex flex-col gap-3 tablet:flex-row">
              <Link
                href={{ pathname: "/contact", query: { topic: SESSION_TOPIC } }}
                className="inline-flex h-12 items-center justify-center rounded-md bg-[#c9a227] px-6 font-semibold text-[#0a323c] hover:brightness-105"
                onClick={() => trackEvent("challenge_cta_clicked", { challenge: CHALLENGE, cta: "session", locale })}
              >
                {t(COPY.ctaPrimary)}
              </Link>
              <Link
                href="/free-tools/ai-governance-quick-check"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/50 px-6 py-2 text-center font-semibold text-white hover:bg-white/10"
                onClick={() => trackEvent("challenge_cta_clicked", { challenge: CHALLENGE, cta: "quick_check", locale })}
              >
                {t(COPY.ctaSecondary)}
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" onClick={start} data-testid="again">
              <RotateCcw className="me-2 h-4 w-4" aria-hidden="true" />
              {t(COPY.again)}
            </Button>
            <Link href="/challenge/agent-zero" className="inline-flex h-10 items-center px-4 font-medium text-primary hover:underline">
              {t(COPY.agentZero)}
            </Link>
            <Link href="/labs/decision-labs" className="inline-flex h-10 items-center px-4 font-medium text-primary hover:underline">
              {t(COPY.moreLabs)}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
