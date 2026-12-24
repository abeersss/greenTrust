"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Download, RotateCcw, Search, Star, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics/track";
import { downloadHref } from "@/lib/downloads";
import { saveProgress } from "@/lib/course/progress";
import { COURSE_PATH, PCAP_FILE, type Bi } from "@/lib/course/dap-course";
import { ACCOUNTS, HUNT_NAMES, HUNT_STORY, QUIZZES, RECOVERY, RISKS, RISK_OWNERS } from "@/lib/course/lab-data";
import { PACKETS, type Packet } from "@/lib/course/packets";
import { compileFilter } from "@/lib/course/packet-filter";
import { simulateRecovery } from "@/lib/course/recovery";

type L = "en" | "ar";
type Item = { id: string; ok: boolean; note?: Bi };
type Result = { score: number; items: Item[] };

const T = {
  check: { en: "Check my answers", ar: "تحقق من إجاباتي" },
  again: { en: "Try again", ar: "حاول مجدداً" },
  score: { en: "Your score", ar: "نتيجتك" },
  err: { en: "Your answers could not be checked. Check your connection and try again.", ar: "تعذّر التحقق من إجاباتك. تأكد من الاتصال وحاول مجدداً." },
  expired: { en: "Your session ended. Log in again to check your answers.", ar: "انتهت جلستك. سجّل الدخول مجدداً للتحقق من إجاباتك." },
  gold: { en: "Gold medal level", ar: "مستوى الميدالية الذهبية" },
  silver: { en: "Silver medal level", ar: "مستوى الميدالية الفضية" },
  bronze: { en: "Bronze medal level", ar: "مستوى الميدالية البرونزية" },
  retry: { en: "Read the notes, then try again.", ar: "اقرأ الملاحظات ثم حاول مجدداً." },
} as const;

function useSubmit(lab: string, locale: L) {
  const [result, setResult] = React.useState<Result | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  async function submit(answers: unknown) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/course-lab", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lab, answers }) });
      if (res.status === 401) throw new Error("401");
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as Result;
      setResult(data);
      saveProgress(lab, data.score);
      trackEvent("course_lab_checked", { lab, score: data.score, locale });
    } catch (e) {
      setError(e instanceof Error && e.message === "401" ? T.expired[locale] : T.err[locale]);
    } finally {
      setBusy(false);
    }
  }
  return { result, busy, error, submit, reset: () => setResult(null) };
}

function ResultBar({ result, locale, onReset }: { result: Result; locale: L; onReset: () => void }) {
  const level = result.score >= 85 ? "gold" : result.score >= 70 ? "silver" : result.score >= 55 ? "bronze" : "retry";
  return (
    <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-card bg-[#071426] p-5 text-white">
      <div>
        <p className="text-sm text-cyan-200">{T.score[locale]}</p>
        <p className="font-display text-4xl font-bold">{result.score} / 100</p>
        <p className="mt-1 text-sm text-slate-200">{T[level][locale]}</p>
      </div>
      <Button type="button" onClick={onReset} className="bg-cyan-400 text-[#071426] hover:bg-cyan-300">
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {T.again[locale]}
      </Button>
    </div>
  );
}

function SubmitRow({ locale, busy, error, disabled, onClick }: { locale: L; busy: boolean; error: string | null; disabled?: boolean; onClick: () => void }) {
  return (
    <div className="mt-6">
      <Button type="button" size="lg" loading={busy} disabled={disabled} onClick={onClick}>
        {T.check[locale]}
      </Button>
      {error && <p role="alert" className="mt-3 text-sm text-danger-600">{error}</p>}
    </div>
  );
}

const Mark = ({ ok, locale }: { ok: boolean; locale: L }) =>
  ok ? (
    <CheckCircle2 className="h-5 w-5 shrink-0 text-success-600" aria-label={locale === "ar" ? "صحيح" : "Correct"} />
  ) : (
    <XCircle className="h-5 w-5 shrink-0 text-danger-600" aria-label={locale === "ar" ? "غير صحيح" : "Not correct"} />
  );

/* ---------------------------------------------------------------- 1. Asset Hunt */
function AssetHunt({ locale }: { locale: L }) {
  const [found, setFound] = React.useState<string[]>([]);
  const [starred, setStarred] = React.useState<string[]>([]);
  const { result, busy, error, submit, reset } = useSubmit("asset-hunt", locale);
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const missed = result ? result.items.filter((i) => !i.ok && !found.includes(i.id)) : [];
  return (
    <div className="grid gap-6 desktop:grid-cols-[1.5fr_1fr]">
      <div className="rounded-card border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-semibold">{locale === "ar" ? "تقرير الجولة الميدانية" : "Site-walk report"}</h2>
        <p className="mb-4 mt-1 text-sm text-text-muted">{locale === "ar" ? "اضغط على كل عبارة تراها أصلاً رقمياً. بعضها ليس أصلاً." : "Select every phrase you think is a digital asset. Some are not."}</p>
        <p className="text-lg leading-[2.3] text-text-primary">
          {HUNT_STORY[locale].map((s, i) =>
            typeof s === "string" ? (
              <React.Fragment key={i}>{s}</React.Fragment>
            ) : (
              <button
                key={s.id}
                type="button"
                disabled={Boolean(result)}
                aria-pressed={found.includes(s.id)}
                onClick={() => {
                  setFound((f) => toggle(f, s.id));
                  setStarred((x) => x.filter((y) => y !== s.id));
                }}
                className={cn(
                  "inline rounded-md px-1.5 py-0.5 text-start underline decoration-dotted underline-offset-4 transition-colors",
                  found.includes(s.id) ? "bg-primary text-text-on-primary no-underline" : "hover:bg-surface-tint"
                )}
              >
                {s.text}
              </button>
            )
          )}
        </p>
      </div>
      <div className="rounded-card border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-semibold">
          {locale === "ar" ? "سجل الأصول" : "Your asset list"} <span className="text-text-muted">({found.length})</span>
        </h2>
        <p className="mb-3 mt-1 text-sm text-text-muted">{locale === "ar" ? "ضع نجمة على ما يبدو بلا مالك." : "Star the assets that seem to have no owner."}</p>
        {found.length === 0 && <p className="rounded-control bg-surface-tint p-4 text-sm">{locale === "ar" ? "لم تختر شيئاً بعد. ابدأ من النص." : "Nothing selected yet. Start in the report."}</p>}
        <ul className="space-y-2">
          {found.map((id) => {
            const r = result?.items.find((i) => i.id === id);
            return (
              <li key={id} className="flex items-center justify-between gap-2 rounded-control border border-border px-3 py-2 text-sm">
                <span className="flex items-center gap-2">{r && <Mark ok={r.ok} locale={locale} />}{HUNT_NAMES[id]![locale]}</span>
                <button type="button" disabled={Boolean(result)} aria-pressed={starred.includes(id)} aria-label={`${locale === "ar" ? "بلا مالك" : "No owner"}: ${HUNT_NAMES[id]![locale]}`} onClick={() => setStarred((x) => toggle(x, id))} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-tint">
                  <Star className={cn("h-5 w-5", starred.includes(id) ? "fill-[#c9a227] text-[#c9a227]" : "text-text-muted")} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        {missed.length > 0 && (
          <p className="mt-4 text-sm">
            <strong>{locale === "ar" ? "فاتك: " : "You missed: "}</strong>
            {missed.map((m) => HUNT_NAMES[m.id]![locale]).join(locale === "ar" ? "، " : ", ")}
          </p>
        )}
        {result ? <ResultBar result={result} locale={locale} onReset={() => { reset(); setFound([]); setStarred([]); }} /> : <SubmitRow locale={locale} busy={busy} error={error} disabled={found.length === 0} onClick={() => submit({ found, starred })} />}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- 2. Risk Board */
const levelClass = (n: number) => (n >= 20 ? "bg-[#b3372f] text-white" : n >= 10 ? "bg-[#e3a008] text-[#071426]" : n >= 5 ? "bg-[#f4d675] text-[#071426]" : "bg-[#bfe3cf] text-[#071426]");
const levelName = (n: number, l: L) => (n >= 20 ? { en: "Critical", ar: "حرج" } : n >= 10 ? { en: "High", ar: "عالٍ" } : n >= 5 ? { en: "Medium", ar: "متوسط" } : { en: "Low", ar: "منخفض" })[l];

function RiskBoard({ locale }: { locale: L }) {
  const blank = () => RISKS.map(() => ({ l: 0, i: 0, owner: "" }));
  const [rows, setRows] = React.useState(blank);
  const { result, busy, error, submit, reset } = useSubmit("risk-board", locale);
  const set = (k: number, patch: Partial<{ l: number; i: number; owner: string }>) => setRows((r) => r.map((x, j) => (j === k ? { ...x, ...patch } : x)));
  const critical = rows.filter((r) => r.l * r.i >= 20).length;
  const ready = rows.every((r) => r.l && r.i && r.owner);
  const tag = (k: number) => (locale === "ar" ? `خ${k + 1}` : `R${k + 1}`);
  const scale = (k: number, f: "l" | "i", label: string) => (
    <fieldset className="flex items-center gap-1">
      <legend className="float-start me-2 w-20 text-sm text-text-muted">{label}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={Boolean(result)} aria-pressed={rows[k]![f] === n} onClick={() => set(k, { [f]: n })} className={cn("h-9 w-9 rounded-md border text-sm font-semibold", rows[k]![f] === n ? "border-primary bg-primary text-text-on-primary" : "border-border-strong hover:bg-surface-tint")}>
          {n}
        </button>
      ))}
    </fieldset>
  );
  return (
    <div className="grid gap-6 desktop:grid-cols-[1.25fr_1fr]">
      <ol className="space-y-4">
        {RISKS.map((r, k) => {
          const s = rows[k]!.l * rows[k]!.i;
          const it = result?.items[k];
          return (
            <li key={k} className="rounded-card border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{r[locale]}</p>
                {it && <Mark ok={it.ok} locale={locale} />}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                {scale(k, "l", locale === "ar" ? "الاحتمال" : "Likelihood")}
                {scale(k, "i", locale === "ar" ? "الأثر" : "Impact")}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="text-sm text-text-muted" htmlFor={`own-${k}`}>{locale === "ar" ? "مالك الخطر" : "Risk owner"}</label>
                <select id={`own-${k}`} disabled={Boolean(result)} value={rows[k]!.owner} onChange={(e) => set(k, { owner: e.target.value })} className="h-10 rounded-control border border-border-strong bg-surface px-3 text-sm">
                  <option value="">{locale === "ar" ? "اختر" : "Choose"}</option>
                  {Object.entries(RISK_OWNERS).map(([id, n]) => <option key={id} value={id}>{n[locale]}</option>)}
                </select>
                {s > 0 && <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", levelClass(s))}>{s} · {levelName(s, locale)}</span>}
              </div>
              {it?.note && <p className="mt-3 rounded-control bg-surface-tint p-3 text-sm">{it.note[locale]}</p>}
            </li>
          );
        })}
      </ol>
      <div className="desktop:sticky desktop:top-24 desktop:self-start">
        <div className="rounded-card border border-border bg-surface p-5">
          <h2 className="font-display text-lg font-semibold">{locale === "ar" ? "الخريطة الحرارية" : "Live heat map"}</h2>
          <div className="mt-4 grid grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] gap-1 text-center text-xs">
            {[5, 4, 3, 2, 1].map((l) => (
              <React.Fragment key={l}>
                <span className="self-center font-semibold text-text-muted">{l}</span>
                {[1, 2, 3, 4, 5].map((i) => {
                  const here = rows.map((r, k) => (r.l === l && r.i === i ? tag(k) : null)).filter(Boolean);
                  return <div key={i} className={cn("flex aspect-[4/3] flex-wrap items-center justify-center gap-1 rounded-md p-1 text-sm font-bold", levelClass(l * i))}>{here.join(" ")}</div>;
                })}
              </React.Fragment>
            ))}
            <span />
            {[1, 2, 3, 4, 5].map((i) => <span key={i} className="font-semibold text-text-muted">{i}</span>)}
          </div>
          <p className="mt-3 text-sm text-text-muted">{locale === "ar" ? "الأرقام على الجانب: الاحتمال. الأرقام في الأسفل: الأثر." : "Side numbers: likelihood. Bottom numbers: impact."}</p>
          {critical > 2 && !result && <p role="alert" className="mt-3 rounded-control bg-warning-50 p-3 text-sm text-warning-600">{locale === "ar" ? `لديك ${critical} مخاطر حرجة. يُسمح باثنين فقط، فأعد الترتيب.` : `You have ${critical} critical risks. Only two are allowed, so rank again.`}</p>}
          {result ? <ResultBar result={result} locale={locale} onReset={() => { reset(); setRows(blank()); }} /> : <SubmitRow locale={locale} busy={busy} error={error} disabled={!ready || critical > 2} onClick={() => submit({ rows })} />}
          {!ready && !result && <p className="mt-2 text-sm text-text-muted">{locale === "ar" ? "قيّم كل المخاطر الثمانية وحدد مالكيها أولاً." : "Score all eight risks and choose owners first."}</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- 3. Traffic Detective */
const CHIPS = ["dns", "http", 'http.request.method == "POST"', "tcp.flags.syn==1 && tcp.flags.ack==0", "tcp.flags.syn==1 && tcp.flags.ack==1", "ip.dst==10.20.3.5"];
const protoClass: Record<string, string> = { DNS: "text-[#0b7a80] dark:text-cyan-300", HTTP: "text-[#8a5a00] dark:text-amber-300", TCP: "text-text-secondary" };

function TrafficDetective({ locale }: { locale: L }) {
  const [filter, setFilter] = React.useState("");
  const [open, setOpen] = React.useState<Packet | null>(null);
  const [a, setA] = React.useState({ user: "", scanner: "", count: "", ports: "", beacon: "" });
  const { result, busy, error, submit, reset } = useSubmit("traffic-detective", locale);
  const test = React.useMemo(() => compileFilter(filter), [filter]);
  const rows = React.useMemo(() => (test ? PACKETS.filter(test) : []), [test]);
  const ar = locale === "ar";
  const qs: { id: string; q: string; fields: { k: keyof typeof a; ph: string }[] }[] = [
    { id: "user", q: ar ? "1. كلمة مرور أي مستخدم تنتقل دون تشفير؟" : "1. Which user’s password travels in clear text?", fields: [{ k: "user", ph: ar ? "اسم المستخدم" : "User name" }] },
    { id: "scanner", q: ar ? "2. أي جهاز يفحص خادم قاعدة البيانات (10.20.3.5)؟ وكم منفذاً جرّب؟" : "2. Which machine scans the database server (10.20.3.5), and how many ports does it try?", fields: [{ k: "scanner", ph: ar ? "عنوان IP" : "IP address" }, { k: "count", ph: ar ? "عدد المنافذ" : "Number of ports" }] },
    { id: "ports", q: ar ? "3. ما المنافذ الثلاثة المفتوحة؟" : "3. Which three ports answered as open?", fields: [{ k: "ports", ph: ar ? "مثال: 80, 443, 25" : "For example 80, 443, 25" }] },
    { id: "beacon", q: ar ? "4. أي جهاز يتصل بالنطاق الغريب نفسه كل 60 ثانية؟" : "4. Which machine contacts the same strange domain every 60 seconds?", fields: [{ k: "beacon", ph: ar ? "عنوان IP" : "IP address" }] },
  ];
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="border-b border-border p-4">
          <label htmlFor="flt" className="text-sm font-medium">{ar ? "مرشح العرض" : "Display filter"}</label>
          <div className="mt-2 flex items-center gap-2" dir="ltr">
            <div className={cn("flex h-11 flex-1 items-center gap-2 rounded-control border-2 px-3 font-mono text-sm", !test ? "border-danger-500" : filter ? "border-success-500" : "border-border-strong")}>
              <Search className="h-4 w-4 text-text-muted" aria-hidden="true" />
              <input id="flt" value={filter} onChange={(e) => setFilter(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" placeholder="dns" className="min-w-0 flex-1 bg-transparent outline-none" aria-invalid={!test} aria-describedby="flt-h" />
              {filter && <button type="button" onClick={() => setFilter("")} aria-label={ar ? "مسح المرشح" : "Clear filter"}><X className="h-4 w-4" /></button>}
            </div>
          </div>
          <p id="flt-h" className={cn("mt-2 text-sm", test ? "text-text-muted" : "text-danger-600")}>
            {test ? (ar ? `تظهر ${rows.length} من ${PACKETS.length} حزمة. اضغط على حزمة لرؤية محتواها.` : `Showing ${rows.length} of ${PACKETS.length} packets. Select a packet to see its content.`) : ar ? "صيغة المرشح غير صحيحة. جرّب أحد الأمثلة." : "This filter is not valid yet. Try one of the examples."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2" dir="ltr">
            {CHIPS.map((c) => <button key={c} type="button" onClick={() => setFilter(c)} className="rounded-full border border-border-strong px-3 py-1.5 font-mono text-xs hover:bg-surface-tint">{c}</button>)}
          </div>
        </div>
        <div className="max-h-[26rem] overflow-auto" dir="ltr" tabIndex={0} aria-label={ar ? "قائمة الحزم" : "Packet list"}>
          <table className="w-full min-w-[46rem] text-start font-mono text-xs">
            <thead className="sticky top-0 bg-[#0e2744] text-white"><tr>{["No.", "Time", "Source", "Destination", "Protocol", "Info"].map((h) => <th key={h} scope="col" className="px-3 py-2 text-start font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.no} onClick={() => setOpen(p)} className={cn("cursor-pointer border-t border-border hover:bg-surface-tint", open?.no === p.no && "bg-surface-tint")}>
                  <td className="px-3 py-1.5"><button type="button" onClick={() => setOpen(p)} className="underline" aria-label={`${ar ? "الحزمة" : "Packet"} ${p.no}`}>{p.no}</button></td>
                  <td className="px-3">{p.time.toFixed(3)}</td><td className="px-3">{p.src}</td><td className="px-3">{p.dst}</td>
                  <td className={cn("px-3 font-bold", protoClass[p.proto])}>{p.proto}</td><td className="max-w-[26rem] truncate px-3">{p.info}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-6 text-center text-sm text-text-muted" dir={ar ? "rtl" : "ltr"}>{ar ? "لا توجد حزم تطابق هذا المرشح." : "No packets match this filter."}</p>}
        </div>
        {open && (
          <div className="border-t border-border bg-[#071426] p-4 font-mono text-xs leading-6 text-slate-100" dir="ltr">
            <p className="font-bold text-cyan-300">Frame {open.no} · {open.src} → {open.dst}</p>
            <p className="break-words">{open.info}</p>
            {open.sp !== undefined && <p>Source port {open.sp}, destination port {open.dp} · SYN={open.syn} ACK={open.ack}</p>}
            {open.q && <p>DNS {open.resp === "1" ? "response" : "query"}: {open.q}</p>}
            {open.form && <p className="text-amber-300">HTML form data: {open.form}</p>}
          </div>
        )}
      </div>
      <div className="rounded-card border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-semibold">{ar ? "نتائج التحقيق" : "Your findings"}</h2>
        <div className="mt-4 grid gap-5 tablet:grid-cols-2">
          {qs.map((q) => {
            const it = result?.items.find((i) => i.id === q.id);
            return (
              <div key={q.id}>
                <p className="flex items-start gap-2 text-sm font-medium">{it && <Mark ok={it.ok} locale={locale} />}{q.q}</p>
                <div className="mt-2 flex gap-2">
                  {q.fields.map((f) => <input key={f.k} dir="ltr" aria-label={`${q.q} ${f.ph}`} disabled={Boolean(result)} value={a[f.k]} placeholder={f.ph} onChange={(e) => setA((x) => ({ ...x, [f.k]: e.target.value }))} className="h-11 w-full min-w-0 rounded-control border border-border-strong bg-surface px-3 text-sm" />)}
                </div>
                {it?.note && <p className="mt-2 rounded-control bg-surface-tint p-3 text-sm">{it.note[locale]}</p>}
              </div>
            );
          })}
        </div>
        {result ? <ResultBar result={result} locale={locale} onReset={reset} /> : <SubmitRow locale={locale} busy={busy} error={error} disabled={Object.values(a).every((v) => !v.trim())} onClick={() => submit(a)} />}
        <a href={downloadHref({ file: PCAP_FILE }, locale, `/${locale}${COURSE_PATH}/traffic-detective`)} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          <Download className="h-4 w-4" aria-hidden="true" />
          {ar ? "حمّل ملف الحركة نفسه لفتحه في Wireshark" : "Download the same traffic file for Wireshark"}
        </a>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- 4. Access Review */
function AccessReview({ locale }: { locale: L }) {
  const [d, setD] = React.useState<(string | null)[]>(ACCOUNTS.map(() => null));
  const { result, busy, error, submit, reset } = useSubmit("access-review", locale);
  const OPT = [["keep", { en: "Keep", ar: "إبقاء" }], ["reduce", { en: "Reduce", ar: "تقليص" }], ["remove", { en: "Remove", ar: "إلغاء" }]] as const;
  const left = d.filter((x) => !x).length;
  return (
    <div>
      <ol className="grid gap-4 tablet:grid-cols-2">
        {ACCOUNTS.map((acc, k) => {
          const it = result?.items[k];
          return (
            <li key={k} className="flex flex-col rounded-card border border-border bg-surface p-5">
              <div className="flex items-start justify-between gap-3"><p className="font-medium">{acc[locale]}</p>{it && <Mark ok={it.ok} locale={locale} />}</div>
              <div role="group" aria-label={acc[locale]} className="mt-4 grid grid-cols-3 gap-2">
                {OPT.map(([id, n]) => <button key={id} type="button" disabled={Boolean(result)} aria-pressed={d[k] === id} onClick={() => setD((x) => x.map((y, j) => (j === k ? id : y)))} className={cn("h-11 rounded-control border text-sm font-semibold", d[k] === id ? "border-primary bg-primary text-text-on-primary" : "border-border-strong hover:bg-surface-tint")}>{n[locale]}</button>)}
              </div>
              {it?.note && <p className="mt-3 rounded-control bg-surface-tint p-3 text-sm">{it.note[locale]}</p>}
            </li>
          );
        })}
      </ol>
      {result ? <ResultBar result={result} locale={locale} onReset={() => { reset(); setD(ACCOUNTS.map(() => null)); }} /> : <SubmitRow locale={locale} busy={busy} error={error} disabled={left > 0} onClick={() => submit({ decisions: d })} />}
      {left > 0 && <p className="mt-2 text-sm text-text-muted">{locale === "ar" ? `حسابات لم تقررها بعد: ${left}` : `Accounts still to decide: ${left}`}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- 5. Recovery Commander */
function RecoveryCommander({ locale }: { locale: L }) {
  const START = ["web", "mail", "portal", "pay", "db", "id", "net"];
  const [order, setOrder] = React.useState(START);
  const [ran, setRan] = React.useState(false);
  const { result, busy, error, submit, reset } = useSubmit("recovery-commander", locale);
  const ar = locale === "ar";
  const by = Object.fromEntries(RECOVERY.map((t) => [t.id, t]));
  const slots = React.useMemo(() => simulateRecovery(order, RECOVERY), [order]);
  const end = Math.max(16, ...slots.map((s) => s.end));
  const move = (k: number, d: number) => {
    setRan(false);
    reset();
    setOrder((o) => {
      const n = [...o];
      const j = k + d;
      if (j < 0 || j >= n.length) return o;
      [n[k], n[j]] = [n[j]!, n[k]!];
      return n;
    });
  };
  return (
    <div className="grid gap-6 desktop:grid-cols-[1fr_1.3fr]">
      <div className="rounded-card border border-border bg-surface p-5">
        <h2 className="font-display text-lg font-semibold">{ar ? "ترتيب الأولوية" : "Priority order"}</h2>
        <p className="mb-4 mt-1 text-sm text-text-muted">{ar ? "لديك فريقان. يأخذ كل فريق متفرغ أول مهمة اكتملت اعتمادياتها." : "You have two crews. A free crew takes the first task whose dependencies are finished."}</p>
        <ol className="space-y-2">
          {order.map((id, k) => {
            const t = by[id]!;
            return (
              <li key={id} className="flex items-center gap-3 rounded-control border border-border px-3 py-2">
                <span className="w-5 text-center font-display text-lg font-bold text-primary">{k + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{t.name[locale]}</p>
                  <p className="text-xs text-text-muted">{ar ? `المدة ${t.hours} س · الهدف ${t.rto} س` : `Takes ${t.hours} h · target ${t.rto} h`}{t.needs.length > 0 && ` · ${ar ? "يحتاج" : "needs"} ${t.needs.map((n) => by[n]!.name[locale]).join(ar ? "، " : ", ")}`}</p>
                </div>
                <button type="button" disabled={k === 0} onClick={() => move(k, -1)} aria-label={`${ar ? "رفع" : "Move up"}: ${t.name[locale]}`} className="flex h-10 w-10 items-center justify-center rounded-md border border-border-strong hover:bg-surface-tint disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" disabled={k === order.length - 1} onClick={() => move(k, 1)} aria-label={`${ar ? "خفض" : "Move down"}: ${t.name[locale]}`} className="flex h-10 w-10 items-center justify-center rounded-md border border-border-strong hover:bg-surface-tint disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ol>
        <Button type="button" size="lg" className="mt-5" loading={busy} onClick={() => { setRan(true); void submit({ order }); }}>{ar ? "ابدأ الاستعادة" : "Run the recovery"}</Button>
        {error && <p role="alert" className="mt-3 text-sm text-danger-600">{error}</p>}
      </div>
      <div className="rounded-card border border-border bg-surface p-5">
        <h2 className="font-display text-lg font-semibold">{ar ? "الجدول الزمني" : "Recovery timeline"}</h2>
        {!ran ? (
          <p className="mt-4 rounded-control bg-surface-tint p-4 text-sm">{ar ? "رتّب المهام ثم ابدأ الاستعادة لترى متى تعود كل خدمة." : "Put the tasks in order, then run the recovery to see when each service returns."}</p>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {slots.map((s) => {
                const t = by[s.id]!;
                return (
                  <li key={s.id}>
                    <div className="flex justify-between gap-2 text-sm"><span className="font-medium">{t.name[locale]}</span><span className={cn("font-semibold", s.met ? "text-success-600" : "text-danger-600")}>{s.start}–{s.end} {ar ? "س" : "h"} · {s.met ? (ar ? "تحقق الهدف" : "target met") : ar ? `فات هدف ${t.rto} س` : `missed ${t.rto} h target`}</span></div>
                    <div className="relative mt-1 h-5 rounded bg-surface-tint">
                      <div className={cn("absolute inset-y-0 rounded", s.met ? "bg-[#0b7a80]" : "bg-[#b3372f]")} style={{ insetInlineStart: `${(s.start / end) * 100}%`, width: `${((s.end - s.start) / end) * 100}%` }} />
                      {t.rto <= end && <div className="absolute -inset-y-1 w-0.5 bg-[#c9a227]" style={{ insetInlineStart: `${(t.rto / end) * 100}%` }} title={`RTO ${t.rto}`} />}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-text-muted">{ar ? "الخط الذهبي هو هدف RTO. ما يتجاوز طول الجدول لا يظهر." : "The gold line is the RTO target. Targets beyond the chart are not drawn."}</p>
            {result && <ResultBar result={result} locale={locale} onReset={() => { reset(); setRan(false); setOrder(START); }} />}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Daily assessment */
function Quiz({ lab, locale }: { lab: string; locale: L }) {
  const qs = QUIZZES[lab]!;
  const [p, setP] = React.useState<(number | null)[]>(qs.map(() => null));
  const { result, busy, error, submit, reset } = useSubmit(lab, locale);
  return (
    <div className="mx-auto max-w-3xl">
      <ol className="space-y-5">
        {qs.map((q, k) => {
          const it = result?.items[k];
          return (
            <li key={k} className="rounded-card border border-border bg-surface p-5">
              <fieldset disabled={Boolean(result)}>
                <legend className="flex items-start gap-2 font-medium">{it && <Mark ok={it.ok} locale={locale} />}<span>{k + 1}. {q.q[locale]}</span></legend>
                <div className="mt-3 grid gap-2">
                  {q.opts.map((o, j) => (
                    <label key={j} className={cn("flex cursor-pointer items-center gap-3 rounded-control border px-4 py-3 text-sm", p[k] === j ? "border-primary bg-surface-tint" : "border-border hover:bg-surface-tint")}>
                      <input type="radio" name={`q${k}`} checked={p[k] === j} onChange={() => setP((x) => x.map((y, i) => (i === k ? j : y)))} className="h-4 w-4 accent-[#0b7a80]" />
                      {o[locale]}
                    </label>
                  ))}
                </div>
              </fieldset>
              {it?.note && <p className="mt-3 rounded-control bg-surface-tint p-3 text-sm">{it.note[locale]}</p>}
            </li>
          );
        })}
      </ol>
      {result ? <ResultBar result={result} locale={locale} onReset={() => { reset(); setP(qs.map(() => null)); }} /> : <SubmitRow locale={locale} busy={busy} error={error} disabled={p.some((x) => x === null)} onClick={() => submit({ picks: p })} />}
    </div>
  );
}

export function CourseLab({ lab, locale }: { lab: string; locale: L }) {
  if (lab === "asset-hunt") return <AssetHunt locale={locale} />;
  if (lab === "risk-board") return <RiskBoard locale={locale} />;
  if (lab === "traffic-detective") return <TrafficDetective locale={locale} />;
  if (lab === "access-review") return <AccessReview locale={locale} />;
  if (lab === "recovery-commander") return <RecoveryCommander locale={locale} />;
  return <Quiz lab={lab} locale={locale} />;
}
