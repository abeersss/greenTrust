"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  AREAS,
  LEVELS,
  SCENARIOS,
  SECTORS,
  SECTOR_NOTES,
  SECTOR_TOP,
  SIZES,
  SIZE_NOTES,
  type AreaKey,
  type L,
  type Level,
  type Scenario,
  type Sector,
  type Size,
} from "@/lib/tabletop/scenarios";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  MessageCircle,
  Printer,
  RotateCcw,
  Users,
} from "lucide-react";

/**
 * CyberAbeer Tabletop Exercise (2026-12-13, CEO request). A facilitator-led,
 * discussion-based exercise that runs entirely in the browser: setup ->
 * scenario -> briefing -> assumptions walk-through -> injects (decisions
 * with feedback and discussion prompts) -> readiness score by area with
 * gaps and best practices, printable as an after-action report. Nothing
 * the team enters leaves the browser.
 */

type Answer = "yes" | "unsure" | "no";
type Step = "setup" | "scenario" | "brief" | "assumptions" | "inject" | "results";

const T = {
  stepSetup: { en: "1. Your team", ar: "١. فريقكم" },
  stepScenario: { en: "2. Scenario", ar: "٢. السيناريو" },
  stepAssumptions: { en: "3. Assumptions", ar: "٣. الافتراضات" },
  stepDecisions: { en: "4. Decisions", ar: "٤. القرارات" },
  stepResults: { en: "5. Readiness", ar: "٥. الجاهزية" },
  teamName: { en: "Team or organisation name (optional, stays on this device)", ar: "اسم الفريق أو المؤسسة (اختياري، يبقى على جهازكم)" },
  size: { en: "Organisation size", ar: "حجم المؤسسة" },
  sector: { en: "Sector", ar: "القطاع" },
  level: { en: "Exercise level", ar: "مستوى التمرين" },
  next: { en: "Next", ar: "التالي" },
  back: { en: "Back", ar: "رجوع" },
  chooseScenario: { en: "Choose a scenario", ar: "اختاروا سيناريو" },
  recommended: { en: "Recommended for your sector", ar: "موصى به لقطاعكم" },
  start: { en: "Start the briefing", ar: "ابدؤوا الإحاطة" },
  objectives: { en: "Exercise objectives", ar: "أهداف التمرين" },
  roles: { en: "Who should be in the room", ar: "من يجب أن يحضر" },
  rules: { en: "Ground rules", ar: "قواعد التمرين" },
  rulesList: [
    { en: "No blame: we are testing plans, not people.", ar: "لا لوم: نختبر الخطط لا الأشخاص." },
    { en: "Answer as you would really act today, not as the policy says.", ar: "أجيبوا بما ستفعلونه فعلًا اليوم، لا بما تقوله السياسة." },
    { en: "The facilitator reads each update aloud; the team agrees one answer.", ar: "يقرأ الميسّر كل مستجد بصوت عالٍ، ويتفق الفريق على إجابة واحدة." },
    { en: "Write down every gap you notice. That is the real result.", ar: "دوّنوا كل ثغرة تلاحظونها، فهي النتيجة الحقيقية." },
  ],
  duration: { en: "Suggested time", ar: "المدة المقترحة" },
  assumptionsTitle: { en: "Walk through your assumptions", ar: "راجعوا افتراضاتكم" },
  assumptionsIntro: {
    en: "Every plan rests on assumptions. Discuss each one and answer honestly for your organisation today. \"Not sure\" is a finding too.",
    ar: "كل خطة تقوم على افتراضات. ناقشوا كل افتراض وأجيبوا بصدق عن وضع مؤسستكم اليوم. وإجابة \"لسنا متأكدين\" نتيجة بحد ذاتها.",
  },
  yes: { en: "True for us", ar: "ينطبق علينا" },
  unsure: { en: "Not sure", ar: "لسنا متأكدين" },
  no: { en: "Not true", ar: "لا ينطبق" },
  answerAll: { en: "Answer every assumption to continue.", ar: "أجيبوا عن جميع الافتراضات للمتابعة." },
  toDecisions: { en: "Start the scenario", ar: "ابدؤوا السيناريو" },
  update: { en: "Update", ar: "مستجد" },
  of: { en: "of", ar: "من" },
  question: { en: "Team decision", ar: "قرار الفريق" },
  hint: { en: "Facilitator hint", ar: "تلميح للميسّر" },
  feedbackBest: { en: "Best practice", ar: "أفضل ممارسة" },
  feedbackPartial: { en: "Partly there", ar: "إجابة جزئية" },
  feedbackRisky: { en: "Risky choice", ar: "اختيار خطِر" },
  discuss: { en: "Discuss before moving on", ar: "ناقشوا قبل الانتقال" },
  nextUpdate: { en: "Next update", ar: "المستجد التالي" },
  seeResults: { en: "See our readiness score", ar: "اعرضوا درجة جاهزيتنا" },
  readiness: { en: "Readiness score", ar: "درجة الجاهزية" },
  byArea: { en: "Readiness by area (NIST CSF 2.0)", ar: "الجاهزية حسب المجال (الإطار NIST CSF 2.0)" },
  gaps: { en: "Priority gaps and best practices", ar: "الثغرات ذات الأولوية وأفضل الممارسات" },
  fromAssumption: { en: "Assumption", ar: "افتراض" },
  fromDecision: { en: "Decision", ar: "قرار" },
  noGaps: { en: "No gaps found in this run. Try the Advanced level or another scenario.", ar: "لم تظهر ثغرات في هذا التمرين. جرّبوا المستوى المتقدم أو سيناريو آخر." },
  context: { en: "Notes for your organisation", ar: "ملاحظات لمؤسستكم" },
  nextSteps: { en: "Next steps after the exercise", ar: "الخطوات التالية بعد التمرين" },
  nextStepsList: [
    { en: "Give every gap an owner and a due date within 2 weeks.", ar: "حدّدوا لكل ثغرة مسؤولًا وموعدًا خلال أسبوعين." },
    { en: "Update the incident plan, contact list and playbooks with what you learned.", ar: "حدّثوا خطة الحوادث وقائمة جهات الاتصال وأدلة الإجراءات بما تعلمتموه." },
    { en: "Re-run this scenario in 3 to 6 months and compare the score.", ar: "أعيدوا هذا السيناريو بعد 3 إلى 6 أشهر وقارنوا الدرجة." },
  ],
  print: { en: "Print or save the report (PDF)", ar: "اطبعوا التقرير أو احفظوه (PDF)" },
  again: { en: "Run another scenario", ar: "نفّذوا سيناريو آخر" },
  reportFor: { en: "After-action report", ar: "تقرير ما بعد التمرين" },
  privacy: {
    en: "Your answers stay in this browser. Nothing is sent or saved by CyberAbeer.",
    ar: "تبقى إجاباتكم في هذا المتصفح، ولا ترسل CyberAbeer أي شيء ولا تحفظه.",
  },
  help: {
    en: "Want an expert-facilitated exercise built around your own systems? Contact CyberAbeer.",
    ar: "تريدون تمرينًا يديره خبير ومبنيًا على أنظمتكم؟ تواصلوا مع CyberAbeer.",
  },
} as const;

const BANDS: { min: number; name: L; text: L; tone: string }[] = [
  {
    min: 80,
    name: { en: "Advanced", ar: "متقدمة" },
    text: { en: "Strong, practised response. Keep testing harder scenarios and track actions to closure.", ar: "استجابة قوية ومجرّبة. استمروا في اختبار سيناريوهات أصعب ومتابعة الإجراءات حتى إغلاقها." },
    tone: "text-success-600 bg-success-50 border-success-500/40",
  },
  {
    min: 60,
    name: { en: "Established", ar: "راسخة" },
    text: { en: "Good foundations with some gaps. Fix the priority gaps below before the next exercise.", ar: "أسس جيدة مع بعض الثغرات. عالجوا الثغرات ذات الأولوية أدناه قبل التمرين القادم." },
    tone: "text-primary bg-primary/5 border-primary/30",
  },
  {
    min: 40,
    name: { en: "Developing", ar: "قيد التطوير" },
    text: { en: "Parts of the response depend on luck or individuals. Write down roles, contacts and decisions.", ar: "أجزاء من الاستجابة تعتمد على الحظ أو على أفراد. وثّقوا الأدوار وجهات الاتصال والقرارات." },
    tone: "text-warning-600 bg-warning-50 border-warning-500/40",
  },
  {
    min: 0,
    name: { en: "Early", ar: "مبكرة" },
    text: { en: "A real incident would be hard to control today. Start with an incident lead, backups and a contact list.", ar: "سيكون من الصعب السيطرة على حادثة حقيقية اليوم. ابدؤوا بتعيين قائد للحوادث، والنسخ الاحتياطية، وقائمة جهات الاتصال." },
    tone: "text-danger-600 bg-danger-50 border-danger-500/40",
  },
];

function bandFor(pct: number) {
  return BANDS.find((b) => pct >= b.min) ?? BANDS[BANDS.length - 1]!;
}

export function TabletopExercise({ locale }: { locale: "en" | "ar" }) {
  const l = locale;
  const t = (x: L) => x[l];
  const [step, setStep] = React.useState<Step>("setup");
  const [team, setTeam] = React.useState("");
  const [size, setSize] = React.useState<Size>("medium");
  const [sector, setSector] = React.useState<Sector>("finance");
  const [level, setLevel] = React.useState<Level>("developing");
  const [scenarioId, setScenarioId] = React.useState<string>("ransomware");
  const [answers, setAnswers] = React.useState<Record<string, Answer>>({});
  const [choices, setChoices] = React.useState<Record<string, number>>({});
  const [injectIdx, setInjectIdx] = React.useState(0);
  const topRef = React.useRef<HTMLDivElement>(null);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) as Scenario;
  const injects = scenario.injects.filter((i) => level === "advanced" || !i.advancedOnly);
  const inject = injects[injectIdx];

  const go = (s: Step) => {
    setStep(s);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const resetRun = () => {
    setAnswers({});
    setChoices({});
    setInjectIdx(0);
    go("scenario");
  };

  // Scoring
  const result = React.useMemo(() => {
    const area: Record<AreaKey, { got: number; max: number }> = {
      govern: { got: 0, max: 0 },
      prepare: { got: 0, max: 0 },
      detect: { got: 0, max: 0 },
      respond: { got: 0, max: 0 },
      recover: { got: 0, max: 0 },
    };
    const gaps: { kind: "a" | "d"; area: AreaKey; title: string; fix: string; weight: number }[] = [];
    for (const a of scenario.assumptions) {
      const ans = answers[a.id];
      const pts = ans === "yes" ? 2 : ans === "unsure" ? 0.5 : 0;
      area[a.area].got += pts;
      area[a.area].max += 2;
      if (ans !== "yes") gaps.push({ kind: "a", area: a.area, title: t(a.text), fix: t(a.fix), weight: 2 - pts });
    }
    for (const i of injects) {
      const c = choices[i.id];
      const opt = c === undefined ? undefined : i.options[c];
      const pts = opt?.score ?? 0;
      area[i.area].got += pts;
      area[i.area].max += 2;
      if (pts < 2) gaps.push({ kind: "d", area: i.area, title: t(i.question) + " " + t(i.time), fix: t(i.bestPractice), weight: 2 - pts });
    }
    const got = Object.values(area).reduce((s, x) => s + x.got, 0);
    const max = Object.values(area).reduce((s, x) => s + x.max, 0);
    const pct = max ? Math.round((got / max) * 100) : 0;
    gaps.sort((x, y) => y.weight - x.weight);
    return { area, pct, gaps };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, choices, scenarioId, level, l]);

  const steps: { key: Step[]; label: L }[] = [
    { key: ["setup"], label: T.stepSetup },
    { key: ["scenario", "brief"], label: T.stepScenario },
    { key: ["assumptions"], label: T.stepAssumptions },
    { key: ["inject"], label: T.stepDecisions },
    { key: ["results"], label: T.stepResults },
  ];
  const currentStepIdx = steps.findIndex((s) => s.key.includes(step));
  const Prev = l === "ar" ? ChevronRight : ChevronLeft;
  const Next = l === "ar" ? ChevronLeft : ChevronRight;

  const selectCls =
    "mt-1 h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary";

  return (
    <div ref={topRef} className="scroll-mt-24 tabletop-tool">
      {/* Progress */}
      <ol className="mb-6 flex flex-wrap gap-2 print:hidden" aria-label="Progress">
        {steps.map((s, i) => (
          <li
            key={s.label.en}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              i === currentStepIdx
                ? "border-primary bg-primary text-text-on-primary"
                : i < currentStepIdx
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-text-muted"
            }`}
            aria-current={i === currentStepIdx ? "step" : undefined}
          >
            {t(s.label)}
          </li>
        ))}
      </ol>

      {step === "setup" && (
        <section className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
          <div className="grid gap-5 tablet:grid-cols-2">
            <label className="block tablet:col-span-2">
              <span className="text-sm font-medium text-text-primary">{t(T.teamName)}</span>
              <input
                value={team}
                onChange={(e) => setTeam(e.target.value.slice(0, 80))}
                className={selectCls}
                maxLength={80}
                autoComplete="organization"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-text-primary">{t(T.size)}</span>
              <select value={size} onChange={(e) => setSize(e.target.value as Size)} className={selectCls}>
                {(Object.keys(SIZES) as Size[]).map((k) => (
                  <option key={k} value={k}>
                    {t(SIZES[k])}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-text-primary">{t(T.sector)}</span>
              <select value={sector} onChange={(e) => setSector(e.target.value as Sector)} className={selectCls}>
                {(Object.keys(SECTORS) as Sector[]).map((k) => (
                  <option key={k} value={k}>
                    {t(SECTORS[k])}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="mt-6">
            <legend className="text-sm font-medium text-text-primary">{t(T.level)}</legend>
            <div className="mt-2 grid gap-3 tablet:grid-cols-3">
              {(Object.keys(LEVELS) as Level[]).map((k) => (
                <label
                  key={k}
                  className={`cursor-pointer rounded-lg border p-4 transition ${
                    level === k ? "border-primary bg-primary/5 ring-2 ring-primary" : "border-border hover:border-primary/50"
                  }`}
                >
                  <input type="radio" name="level" value={k} checked={level === k} onChange={() => setLevel(k)} className="sr-only" />
                  <span className="block font-semibold text-text-primary">{t(LEVELS[k].name)}</span>
                  <span className="mt-1 block text-sm text-text-secondary">{t(LEVELS[k].desc)}</span>
                  <span className="mt-2 flex items-center gap-1 text-xs text-text-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {t(LEVELS[k].minutes)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-6 flex justify-end">
            <Button onClick={() => go("scenario")}>
              {t(T.next)} <Next className="ms-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "scenario" && (
        <section>
          <h2 className="font-display text-xl font-semibold text-text-primary">{t(T.chooseScenario)}</h2>
          <div className="mt-4 grid gap-4 tablet:grid-cols-2">
            {[...SCENARIOS]
              .sort((a, b) => Number(SECTOR_TOP[sector].includes(b.id)) - Number(SECTOR_TOP[sector].includes(a.id)))
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setScenarioId(s.id);
                    setAnswers({});
                    setChoices({});
                    setInjectIdx(0);
                    go("brief");
                  }}
                  className="rounded-xl border border-border bg-surface p-5 text-start transition hover:border-primary hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {SECTOR_TOP[sector].includes(s.id) && (
                    <span className="mb-2 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {t(T.recommended)}
                    </span>
                  )}
                  <span className="block font-semibold text-text-primary">{t(s.title)}</span>
                  <span className="mt-1 block text-sm text-text-secondary">{t(s.summary)}</span>
                </button>
              ))}
          </div>
          <div className="mt-6">
            <Button variant="ghost" onClick={() => go("setup")}>
              <Prev className="me-1 h-4 w-4" aria-hidden="true" /> {t(T.back)}
            </Button>
          </div>
        </section>
      )}

      {step === "brief" && (
        <section className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
          <h2 className="font-display text-2xl font-bold text-text-primary">{t(scenario.title)}</h2>
          <p className="mt-2 text-text-secondary">{t(scenario.summary)}</p>
          <div className="mt-6 grid gap-6 tablet:grid-cols-2">
            <div>
              <h3 className="font-semibold text-text-primary">{t(T.objectives)}</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-text-secondary">
                {scenario.objectives.map((o) => (
                  <li key={o.en}>{t(o)}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-text-primary">
                <Users className="h-4 w-4 text-primary" aria-hidden="true" /> {t(T.roles)}
              </h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-text-secondary">
                {scenario.roles.map((o) => (
                  <li key={o.en}>{t(o)}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 rounded-lg bg-neutral-50 p-4 dark:bg-white/5">
            <h3 className="font-semibold text-text-primary">{t(T.rules)}</h3>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-text-secondary">
              {T.rulesList.map((o) => (
                <li key={o.en}>{t(o)}</li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-1 text-sm text-text-muted">
              <Clock className="h-4 w-4" aria-hidden="true" /> {t(T.duration)}: {t(LEVELS[level].minutes)}
            </p>
          </div>
          <div className="mt-6 flex justify-between">
            <Button variant="ghost" onClick={() => go("scenario")}>
              <Prev className="me-1 h-4 w-4" aria-hidden="true" /> {t(T.back)}
            </Button>
            <Button onClick={() => go("assumptions")}>
              {t(T.next)} <Next className="ms-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "assumptions" && (
        <section>
          <h2 className="font-display text-xl font-semibold text-text-primary">{t(T.assumptionsTitle)}</h2>
          <p className="mt-1 text-text-secondary">{t(T.assumptionsIntro)}</p>
          <ol className="mt-5 space-y-4">
            {scenario.assumptions.map((a, idx) => (
              <li key={a.id} className="rounded-xl border border-border bg-surface p-5">
                <p className="font-medium text-text-primary">
                  <span className="me-2 text-primary">{idx + 1}.</span>
                  {t(a.text)}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {t(AREAS[a.area].name)} · CSF {AREAS[a.area].csf}
                </p>
                <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t(a.text)}>
                  {(["yes", "unsure", "no"] as Answer[]).map((v) => {
                    const on = answers[a.id] === v;
                    const tone =
                      v === "yes"
                        ? "border-success-500 bg-success-50 text-success-600"
                        : v === "unsure"
                          ? "border-warning-500 bg-warning-50 text-warning-600"
                          : "border-danger-500 bg-danger-50 text-danger-600";
                    return (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setAnswers((p) => ({ ...p, [a.id]: v }))}
                        className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                          on ? tone : "border-border-strong text-text-secondary hover:border-primary"
                        }`}
                      >
                        {t(T[v])}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
          {Object.keys(answers).length < scenario.assumptions.length && (
            <p className="mt-4 text-sm text-text-muted">{t(T.answerAll)}</p>
          )}
          <div className="mt-6 flex justify-between">
            <Button variant="ghost" onClick={() => go("brief")}>
              <Prev className="me-1 h-4 w-4" aria-hidden="true" /> {t(T.back)}
            </Button>
            <Button
              disabled={scenario.assumptions.some((a) => !answers[a.id])}
              onClick={() => {
                setInjectIdx(0);
                go("inject");
              }}
            >
              {t(T.toDecisions)} <Next className="ms-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "inject" && inject && (
        <section className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {t(T.update)} {injectIdx + 1} {t(T.of)} {injects.length}
            </span>
            <span className="flex items-center gap-1 text-sm font-medium text-text-secondary">
              <Clock className="h-4 w-4" aria-hidden="true" /> {t(inject.time)}
            </span>
          </div>
          <blockquote className="mt-4 border-s-4 border-primary bg-neutral-50 p-4 text-text-primary dark:bg-white/5">
            {t(inject.situation)}
          </blockquote>
          <h3 className="mt-5 font-semibold text-text-primary">
            {t(T.question)}: {t(inject.question)}
          </h3>
          {level === "starter" && (
            <p className="mt-2 flex items-start gap-2 text-sm text-text-secondary">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" aria-hidden="true" />
              <span>
                <strong>{t(T.hint)}:</strong> {t(inject.hint)}
              </span>
            </p>
          )}
          <div className="mt-4 space-y-3" role="radiogroup" aria-label={t(inject.question)}>
            {inject.options.map((o, oi) => {
              const chosen = choices[inject.id];
              const isChosen = chosen === oi;
              const revealed = chosen !== undefined;
              const tone =
                o.score === 2 ? "border-success-500 bg-success-50" : o.score === 1 ? "border-warning-500 bg-warning-50" : "border-danger-500 bg-danger-50";
              return (
                <button
                  key={oi}
                  type="button"
                  role="radio"
                  aria-checked={isChosen}
                  disabled={revealed}
                  onClick={() => setChoices((p) => ({ ...p, [inject.id]: oi }))}
                  className={`block w-full rounded-lg border p-4 text-start text-sm transition ${
                    isChosen ? tone + " text-text-primary" : revealed ? "border-border opacity-60" : "border-border-strong hover:border-primary"
                  }`}
                >
                  <span className="font-medium">{t(o.text)}</span>
                  {isChosen && (
                    <span className="mt-2 block text-text-secondary">
                      <strong>
                        {o.score === 2 ? t(T.feedbackBest) : o.score === 1 ? t(T.feedbackPartial) : t(T.feedbackRisky)}:
                      </strong>{" "}
                      {t(o.why)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {choices[inject.id] !== undefined && (
            <div className="mt-5 space-y-3">
              <p className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-text-primary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <strong>{t(T.feedbackBest)}:</strong> {t(inject.bestPractice)}
                </span>
              </p>
              <div className="rounded-lg bg-neutral-50 p-4 dark:bg-white/5">
                <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                  <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" /> {t(T.discuss)}
                </p>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-text-secondary">
                  {inject.discuss.map((d) => (
                    <li key={d.en}>{t(d)}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <div className="mt-6 flex justify-between">
            <Button
              variant="ghost"
              onClick={() => (injectIdx === 0 ? go("assumptions") : setInjectIdx(injectIdx - 1))}
            >
              <Prev className="me-1 h-4 w-4" aria-hidden="true" /> {t(T.back)}
            </Button>
            <Button
              disabled={choices[inject.id] === undefined}
              onClick={() => {
                if (injectIdx + 1 < injects.length) {
                  setInjectIdx(injectIdx + 1);
                  requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                } else go("results");
              }}
            >
              {injectIdx + 1 < injects.length ? t(T.nextUpdate) : t(T.seeResults)}{" "}
              <Next className="ms-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "results" && (
        <section className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              CyberAbeer · {t(T.reportFor)}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-text-primary">
              {t(scenario.title)}
              {team ? ` · ${team}` : ""}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {t(SECTORS[sector])} · {t(SIZES[size])} · {t(LEVELS[level].name)} ·{" "}
              {new Date().toLocaleDateString(l === "ar" ? "ar-KW" : "en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            {(() => {
              const b = bandFor(result.pct);
              return (
                <div className={`mt-5 flex flex-col gap-4 rounded-xl border p-5 tablet:flex-row tablet:items-center ${b.tone}`}>
                  <div className="text-center tablet:w-40">
                    <div className="font-display text-5xl font-bold" dir="ltr">
                      {result.pct}%
                    </div>
                    <div className="mt-1 text-sm font-semibold">{t(T.readiness)}</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{t(b.name)}</div>
                    <p className="mt-1 text-sm text-text-primary">{t(b.text)}</p>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
            <h3 className="font-semibold text-text-primary">{t(T.byArea)}</h3>
            <div className="mt-4 space-y-3">
              {(Object.keys(AREAS) as AreaKey[])
                .filter((k) => result.area[k].max > 0)
                .map((k) => {
                  const a = result.area[k];
                  const pct = Math.round((a.got / a.max) * 100);
                  const bar = pct >= 80 ? "bg-success-500" : pct >= 60 ? "bg-primary" : pct >= 40 ? "bg-warning-500" : "bg-danger-500";
                  return (
                    <div key={k}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-text-primary">
                          {t(AREAS[k].name)} <span className="text-text-muted">({AREAS[k].csf})</span>
                        </span>
                        <span dir="ltr" className="font-semibold text-text-primary">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                        <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 tablet:p-7">
            <h3 className="flex items-center gap-2 font-semibold text-text-primary">
              <AlertTriangle className="h-4 w-4 text-warning-600" aria-hidden="true" /> {t(T.gaps)}
            </h3>
            {result.gaps.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">{t(T.noGaps)}</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {result.gaps.map((g, i) => (
                  <li key={i} className="rounded-lg border border-border p-4 text-sm">
                    <p className="text-xs font-semibold text-text-muted">
                      {g.kind === "a" ? t(T.fromAssumption) : t(T.fromDecision)} · {t(AREAS[g.area].name)}
                    </p>
                    <p className="mt-1 text-text-primary">{g.title}</p>
                    <p className="mt-2 flex items-start gap-2 text-text-secondary">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{g.fix}</span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="grid gap-6 tablet:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="font-semibold text-text-primary">{t(T.context)}</h3>
              <p className="mt-2 text-sm text-text-secondary">{t(SECTOR_NOTES[sector])}</p>
              <p className="mt-2 text-sm text-text-secondary">{t(SIZE_NOTES[size])}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="font-semibold text-text-primary">{t(T.nextSteps)}</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-text-secondary">
                {T.nextStepsList.map((o) => (
                  <li key={o.en}>{t(o)}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 print:hidden">
            <Button onClick={() => window.print()}>
              <Printer className="me-2 h-4 w-4" aria-hidden="true" /> {t(T.print)}
            </Button>
            <Button variant="outline" onClick={resetRun}>
              <RotateCcw className="me-2 h-4 w-4" aria-hidden="true" /> {t(T.again)}
            </Button>
          </div>
          <p className="text-sm text-text-muted">{t(T.help)}</p>
        </section>
      )}

      <p className="mt-6 text-xs text-text-muted print:hidden">{t(T.privacy)}</p>
    </div>
  );
}
