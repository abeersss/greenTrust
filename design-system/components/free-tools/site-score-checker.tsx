"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertTriangle, XCircle, Info, Loader2, Printer, RotateCcw } from "lucide-react";
import { CATEGORY_TITLES, ERRORS, FINDINGS, fill } from "@/lib/site-score/messages";
import type { Finding, SiteScoreReport } from "@/lib/site-score/types";

type L = "en" | "ar";

const UI = {
  label: { en: "Website to check", ar: "الموقع المراد فحصه" },
  placeholder: { en: "example.com", ar: "example.com" },
  button: { en: "Get the grade", ar: "احصل على التقييم" },
  checking: { en: "Checking public information…", ar: "جارٍ فحص المعلومات العامة…" },
  consent: {
    en: "SiteScore only reads public information, the same as any visitor. Nothing you type is stored.",
    ar: "يقرأ سايت سكور المعلومات العامة فقط، كأي زائر. لا نحفظ أي شيء تكتبه.",
  },
  scoreFor: { en: "Security grade for", ar: "التقييم الأمني لـ" },
  outOf: { en: "out of 100", ar: "من 100" },
  checkedAt: { en: "Checked", ar: "تم الفحص" },
  fixFirst: { en: "Fix first", ar: "أصلح أولًا" },
  howTo: { en: "How to fix:", ar: "طريقة الإصلاح:" },
  allGood: { en: "Nothing urgent to fix. Well done.", ar: "لا يوجد ما يستدعي الإصلاح العاجل. أحسنتم." },
  print: { en: "Print or save as PDF", ar: "اطبع أو احفظ كملف PDF" },
  again: { en: "Check another website", ar: "افحص موقعًا آخر" },
  note: {
    en: "This grade covers only what is visible from outside. It is not a full security assessment, an audit or a certification.",
    ar: "يغطي هذا التقييم ما يظهر من الخارج فقط، وليس تقييمًا أمنيًا شاملًا أو تدقيقًا أو شهادة.",
  },
};

const GRADE_STYLE: Record<string, string> = {
  A: "border-green-600 text-green-700",
  B: "border-lime-600 text-lime-700",
  C: "border-amber-500 text-amber-700",
  D: "border-orange-600 text-orange-700",
  F: "border-red-600 text-red-700",
};

function StatusIcon({ s }: { s: Finding["status"] }) {
  if (s === "pass") return <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-label="pass" />;
  if (s === "warn") return <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-label="warning" />;
  if (s === "fail") return <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-label="fail" />;
  return <Info className="mt-0.5 h-5 w-5 shrink-0 text-text-muted" aria-label="info" />;
}

export function SiteScoreChecker({ locale }: { locale: L }) {
  const l = locale;
  const [domain, setDomain] = useState("");
  const [hp, setHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SiteScoreReport | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/site-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, website: hp }),
      });
      const data = (await res.json()) as { ok: boolean; report?: SiteScoreReport; error?: string };
      if (data.ok && data.report) setReport(data.report);
      else setError(data.error ?? "invalid");
    } catch {
      setError("network");
    } finally {
      setLoading(false);
    }
  }

  const priorities = report
    ? report.findings
        .filter((x) => x.status === "fail" || x.status === "warn")
        .sort((a, b) => (a.status === b.status ? b.weight - a.weight : a.status === "fail" ? -1 : 1))
        .slice(0, 3)
    : [];

  return (
    <div>
      <form onSubmit={onSubmit} className="rounded-lg border border-primary/40 bg-surface p-5 tablet:p-6 print:hidden" noValidate>
        <label htmlFor="ss-domain" className="block font-semibold text-text-primary">
          {UI.label[l]}
        </label>
        <div className="mt-2 flex flex-col gap-3 tablet:flex-row">
          <input
            id="ss-domain"
            name="domain"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            dir="ltr"
            maxLength={300}
            required
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder={UI.placeholder[l]}
            className="min-h-11 flex-1 rounded-md border border-border bg-surface-raised px-3 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {/* Honeypot for bots; hidden from people and screen readers. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
            className="hidden"
          />
          <Button type="submit" disabled={loading || !domain.trim()} className="min-h-11">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {loading ? UI.checking[l] : UI.button[l]}
          </Button>
        </div>
        <p className="mt-3 text-sm text-text-muted">{UI.consent[l]}</p>
        <div aria-live="polite">
          {error && <p className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-800">{(ERRORS[error] ?? ERRORS.invalid!)[l]}</p>}
        </div>
      </form>

      {report && (
        <section aria-live="polite" aria-labelledby="ss-result" className="mt-8 rounded-lg border border-border bg-surface-raised p-5 tablet:p-6">
          <div className="flex flex-col items-center gap-5 text-center tablet:flex-row tablet:text-start">
            <div
              className={`flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-8 bg-surface ${GRADE_STYLE[report.grade]}`}
            >
              <span className="font-display text-5xl font-bold leading-none">{report.grade}</span>
            </div>
            <div>
              <p className="text-sm text-text-muted">{UI.scoreFor[l]}</p>
              <h2 id="ss-result" dir="ltr" className="font-display text-2xl font-bold text-text-primary">
                {report.domain}
              </h2>
              <p className="mt-1 text-text-secondary">
                {report.score} {UI.outOf[l]}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {UI.checkedAt[l]}:{" "}
                {new Intl.DateTimeFormat(l === "ar" ? "ar-KW" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(
                  new Date(report.checkedAt),
                )}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-md border border-primary/30 bg-surface p-4">
            <h3 className="font-semibold text-text-primary">{UI.fixFirst[l]}</h3>
            {priorities.length === 0 ? (
              <p className="mt-2 text-text-secondary">{UI.allGood[l]}</p>
            ) : (
              <ol className="mt-2 list-decimal space-y-2 ps-5 text-text-secondary">
                {priorities.map((x) => {
                  const m = FINDINGS[x.id];
                  return <li key={x.id}>{m?.fix ? fill(m.fix[l], x.params) : m ? fill(m.title[l], x.params) : x.id}</li>;
                })}
              </ol>
            )}
          </div>

          {(["email", "padlock", "browser", "domain"] as const).map((cat) => {
            const items = report.findings.filter((x) => x.category === cat);
            if (!items.length) return null;
            return (
              <div key={cat} className="mt-6">
                <h3 className="font-display text-lg font-semibold text-text-primary">{CATEGORY_TITLES[cat]![l]}</h3>
                <ul className="mt-3 space-y-3">
                  {items.map((x) => {
                    const m = FINDINGS[x.id];
                    if (!m) return null;
                    return (
                      <li key={x.id} className="flex gap-3">
                        <StatusIcon s={x.status} />
                        <div>
                          <p className="text-text-primary">{fill(m.title[l], x.params)}</p>
                          {m.fix && (x.status === "fail" || x.status === "warn") && (
                            <p className="mt-1 text-sm text-text-secondary">
                              <span className="font-medium">{UI.howTo[l]}</span> {fill(m.fix[l], x.params)}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          <p className="mt-6 text-sm text-text-muted">{UI.note[l]}</p>

          <div className="mt-5 flex flex-wrap gap-3 print:hidden">
            <Button type="button" variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              {UI.print[l]}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setReport(null);
                setDomain("");
                document.getElementById("ss-domain")?.focus();
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {UI.again[l]}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
