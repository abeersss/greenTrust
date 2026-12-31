import { GraduationCap } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import type { AppLocale } from "@/lib/i18n/config";
import { CERT_NAMES, activityForChallengeKey, type CpeActivity } from "@/lib/cpe/alignment";
import { CopyRecordButton } from "@/components/cpe/copy-record-button";

/**
 * "My CPE record" on /account (Dr. Abeer, 31 Dec 2026). One row per lab or
 * CTF challenge the learner completed (attempts with status completed;
 * latest date wins), with its CISSP / CISM / CISA domains. No hours are
 * shown: play time is not measured reliably, so learners report the time
 * they actually spent (see /cpe).
 */
const C = {
  h: { en: "My CPE record", ar: "سجل ساعات CPE الخاص بي" },
  intro: {
    en: "Activities you completed on CyberAbeer and the exam domains they practise. Report the time you actually spent, in quarter-hour steps, in your ISC2 or ISACA account.",
    ar: "الأنشطة التي أتممتها في CyberAbeer ومجالات الاختبار التي تتدرّب عليها. سجّل الوقت الذي قضيته فعلاً، بخطوات ربع ساعة، في حسابك لدى ISC2 أو ISACA.",
  },
  empty: { en: "Complete a Decision Lab or a CTF challenge and it will appear here.", ar: "أتمم معمل قرار أو تحدي CTF وسيظهر هنا." },
  activity: { en: "Activity", ar: "النشاط" },
  date: { en: "Completed", ar: "تاريخ الإتمام" },
  copy: { en: "Copy record", ar: "نسخ السجل" },
  copied: { en: "Copied", ar: "تم النسخ" },
  how: { en: "How to claim CPEs", ar: "كيف تسجّل ساعات CPE" },
  provider: { en: "Provider: CyberAbeer (cyberabeer.com)", ar: "الجهة المقدِّمة: CyberAbeer (cyberabeer.com)" },
};

export function MyCpeRecord({ locale, attempts }: { locale: AppLocale; attempts: { key: string; completedAt: string | null }[] }) {
  const latest = new Map<string, { a: CpeActivity; at: string }>();
  for (const x of attempts) {
    const a = activityForChallengeKey(x.key);
    if (!a || !x.completedAt) continue;
    const prev = latest.get(a.href);
    if (!prev || prev.at < x.completedAt) latest.set(a.href, { a, at: x.completedAt });
  }
  const rows = [...latest.values()].sort((p, q) => (p.at < q.at ? 1 : -1));
  const fmt = (iso: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en-GB", { year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));
  const dom = (a: CpeActivity) => CERT_NAMES.map((c) => (a[c].length ? `${c} ${a[c].map((d) => `D${d}`).join(", ")}` : "")).filter(Boolean).join(" · ");
  const text = [C.h[locale], C.provider[locale], ...rows.map((r) => `${r.at.slice(0, 10)}  ${r.a.title[locale]}  (${dom(r.a)})`)].join("\n");

  return (
    <section className="mt-8" aria-labelledby="my-cpe-h">
      <h2 id="my-cpe-h" className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
        <GraduationCap className="h-5 w-5 text-primary" aria-hidden="true" />
        {C.h[locale]}
      </h2>
      <p className="mt-1 text-sm text-text-muted">{C.intro[locale]}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-text-muted">{C.empty[locale]}</p>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto rounded-lg border border-border" tabIndex={0} aria-label={C.h[locale]}>
            <table className="w-full min-w-[34rem] text-start text-sm">
              <thead className="bg-surface-tint">
                <tr>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">{C.activity[locale]}</th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">{C.date[locale]}</th>
                  {CERT_NAMES.map((c) => <th key={c} scope="col" className="px-3 py-2 text-start font-semibold" dir="ltr">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.a.href} className="border-t border-border">
                    <th scope="row" className="px-3 py-2 text-start font-medium"><Link href={r.a.href} className="text-primary hover:underline">{r.a.title[locale]}</Link></th>
                    <td className="whitespace-nowrap px-3 py-2">{fmt(r.at)}</td>
                    {CERT_NAMES.map((c) => <td key={c} className="px-3 py-2">{r.a[c].map((d) => `D${d}`).join(", ")}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <CopyRecordButton text={text} label={C.copy[locale]} done={C.copied[locale]} />
            <Link href="/cpe" className="text-sm font-medium text-primary hover:underline">{C.how[locale]}</Link>
          </div>
        </>
      )}
    </section>
  );
}
