import { getTranslations } from "next-intl/server";
import { SiteBreadcrumb } from "@/components/site/site-breadcrumb";
import { Link } from "@/lib/i18n/navigation";
import type { AppLocale } from "@/lib/i18n/config";
import { LEGAL, LEGAL_DOCS, type LegalDoc } from "@/lib/legal/content";

const C = {
  updated: { en: "Last updated", ar: "آخر تحديث" },
  related: { en: "Related", ar: "ذات صلة" },
  questions: { en: "Questions? Email", ar: "لديك سؤال؟ راسلنا على" },
} as const;

/** Shared layout for /terms, /privacy and /refund-policy (bilingual, RTL-aware). */
export async function LegalPage({ doc, locale }: { doc: LegalDoc; locale: AppLocale }) {
  const l = locale;
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const others = Object.values(LEGAL_DOCS).filter((d) => d.slug !== doc.slug);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 tablet:px-6" data-testid={`legal-${doc.slug}`}>
      <SiteBreadcrumb items={[{ label: tNav("home"), href: "/" }, { label: doc.title[l] }]} />
      <header className="mt-6 border-b border-border pb-6">
        <h1 className="font-display text-3xl font-bold text-text-primary tablet:text-4xl">{doc.title[l]}</h1>
        <p className="mt-2 text-sm text-text-secondary">
          {C.updated[l]}: {LEGAL.updated[l]}
        </p>
        <p className="mt-4 text-text-primary">{doc.intro[l]}</p>
      </header>

      <div className="mt-8 space-y-8">
        {doc.sections.map((s) => {
          const paras = s.body[l];
          const items = paras.filter((p) => p.startsWith("• "));
          const plain = paras.filter((p) => !p.startsWith("• "));
          return (
            <section key={s.heading.en}>
              <h2 className="font-display text-xl font-semibold text-text-primary">{s.heading[l]}</h2>
              {items.length > 0 && (
                <ul className="mt-3 list-disc space-y-2 ps-5 text-text-secondary">
                  {items.map((p) => (
                    <li key={p}>{p.slice(2)}</li>
                  ))}
                </ul>
              )}
              {plain.map((p) => (
                <p key={p} className="mt-3 leading-relaxed text-text-secondary">
                  {p}
                </p>
              ))}
            </section>
          );
        })}
      </div>

      <footer className="mt-12 rounded-lg border border-border bg-surface p-5 text-sm text-text-secondary">
        <p>
          {C.questions[l]}{" "}
          <a href={`mailto:${LEGAL.email}`} className="font-medium text-primary hover:underline" dir="ltr">
            {LEGAL.email}
          </a>
        </p>
        <p className="mt-3">
          {C.related[l]}:{" "}
          {others.map((d, i) => (
            <span key={d.slug}>
              {i > 0 && " · "}
              <Link href={`/${d.slug}`} className="text-primary hover:underline">
                {d.title[l]}
              </Link>
            </span>
          ))}
        </p>
      </footer>
    </div>
  );
}
