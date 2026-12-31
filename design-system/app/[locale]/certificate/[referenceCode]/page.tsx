import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/navigation";
import { pick } from "@/lib/challenges/bilingual";
import { verifyCertificate } from "@/lib/actions/certificate";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteUrl } from "@/lib/seo/site";
import CertificateShareButton from "@/components/certificate/certificate-share-button";
import { ShieldCheck, ShieldX } from "lucide-react";
import { CpeAlignmentCard } from "@/components/cpe/cpe-alignment-card";
import { ALL_CTF, decisionAlignment, mergeAlignment } from "@/lib/cpe/alignment";

// Decorative fonts for the certificate artwork only (English name /
// title styling). Arabic keeps the site's existing font-display
// family, which already has proper Arabic glyph coverage.

const copy = {
  title: { en: "CTF Completion Certificate", ar: "شهادة إتمام تحديات CTF" },
  validBadge: { en: "Verified certificate", ar: "شهادة موثّقة" },
  certificateWord: { en: "Certificate", ar: "شهادة" },
  ofAchievement: { en: "of Achievement", ar: "إنجاز" },
  issuedTo: { en: "This certificate is proudly presented to", ar: "تُمنح هذه الشهادة بكل فخر إلى" },
  bodyText: {
    en: "for successfully completing all six CyberAbeer Capture-the-Flag challenges, each cleared at 80% or higher.",
    ar: "لإتمامه/إتمامها بنجاح جميع تحديات CyberAbeer الستة من نوع Capture the Flag، بنسبة 80% أو أكثر لكل تحدٍ.",
  },
  issuedOn: { en: "Issued on", ar: "تاريخ الإصدار" },
  reference: { en: "Reference code", ar: "رمز المرجع" },
  signature: { en: "Dr. Abeer Alshammari", ar: "د. عبير الشمري" },
  signatureTitle: { en: "Founder, CyberAbeer", ar: "المؤسِّسة، CyberAbeer" },
  cpeBody: {
    en: "CPE record: the holder may report the time they spent on this achievement as CPE for CISSP (ISC2, Group A), CISM or CISA (ISACA), in quarter-hour steps. This verified page is the proof. Domains practised:",
    ar: "سجل CPE: يمكن لحامل الشهادة تسجيل الوقت الذي قضاه في هذا الإنجاز كساعات CPE لشهادة CISSP (ISC2، المجموعة A) أو CISM أو CISA (ISACA)، بخطوات ربع ساعة. هذه الصفحة الموثّقة هي الإثبات. المجالات التي تدرّب عليها:",
  },
  verifyNote: {
    en: "Authenticated on cyberabeer.com. Visit this page directly at any time to re-verify.",
    ar: "تم التحقق عبر موقع cyberabeer.com. زر هذه الصفحة مباشرة في أي وقت لإعادة التحقق.",
  },
  shareLabel: { en: "Share", ar: "مشاركة" },
  notFoundTitle: { en: "Certificate not found", ar: "الشهادة غير موجودة" },
  notFoundBody: {
    en: "We could not verify a certificate with this reference code. Double-check the link, or contact support if you believe this is an error.",
    ar: "تعذّر التحقق من وجود شهادة بهذا الرمز المرجعي. تحقق من الرابط، أو تواصل مع الدعم إذا كنت تعتقد أن هذا خطأ.",
  },
  backHome: { en: "← Back to CyberAbeer", ar: "← العودة إلى CyberAbeer" },
} as const;

/**
 * Wording that depends on which achievement the certificate is for
 * (2026-12-05: the AI Data Exposure Challenge joined the CTF
 * certificate on the same verification page).
 */
function typeCopy(type: string | undefined, metadata: Record<string, unknown> | undefined, l: AppLocale) {
  if (type === "ai_data_exposure") {
    const protection = Number(metadata?.protection ?? 100);
    const usefulness = Number(metadata?.usefulness ?? 0);
    return {
      title: l === "ar" ? "شهادة تحدي تسرّب البيانات إلى الذكاء الاصطناعي" : "AI Data Exposure Challenge Certificate",
      body:
        l === "ar"
          ? `لإتمامه/إتمامها تحدي تسرّب البيانات إلى الذكاء الاصطناعي من CyberAbeer بنجاح: إزالة كل البيانات الحساسة قبل إرسال الرسالة إلى أداة ذكاء اصطناعي عامة، بحماية ${protection}% وفائدة ${usefulness}%.`
          : `for successfully completing the CyberAbeer AI Data Exposure Challenge: removing every sensitive detail before a message reached a public AI tool, with ${protection}% protection and ${usefulness}% usefulness.`,
      seal: l === "ar" ? "مشارك آمن" : "AI-SAFE SHARER",
      share:
        l === "ar"
          ? "حصلت على شهادة تحدي تسرّب البيانات إلى الذكاء الاصطناعي من CyberAbeer!"
          : "I just earned my CyberAbeer AI Data Exposure Challenge certificate!",
      ogSub:
        l === "ar"
          ? "أتمّ تحدي تسرّب البيانات إلى الذكاء الاصطناعي دون تسريب أي سر"
          : "Completed the AI Data Exposure Challenge with zero secrets leaked",
    };
  }
  return {
    title: pick(copy.title, l),
    body: pick(copy.bodyText, l),
    seal: l === "ar" ? "تحديات CTF" : "CTF COMPLETE",
    share: l === "ar" ? "حصلت على شهادة إتمام تحديات CyberAbeer CTF!" : "I just earned my CyberAbeer CTF Completion Certificate!",
    ogSub: "",
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; referenceCode: string }>;
}): Promise<Metadata> {
  const { locale, referenceCode } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const result = await verifyCertificate(referenceCode);
  const metaCopy = typeCopy(result.certificateType, result.metadata, l);

  // Founder instruction (2026-08-04): "make sharing for certificate
  // as an image post with link to site." Only wire a real OG/Twitter
  // image once the certificate actually verified -- an unresolved
  // reference code has no name or issue date to render, and this
  // page's own notFound branch below already handles that case with
  // plain text, no image needed. buildMetadata's own `ogImagePath`
  // param already builds correctly-shaped openGraph/twitter blocks,
  // so passing the certificate image straight through here is safer
  // than manually re-assembling those objects.
  let ogImagePath: string | undefined;
  if (result.found) {
    const issuedDate = result.issuedAt
      ? new Date(result.issuedAt).toLocaleDateString(l === "ar" ? "ar" : "en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "";
    ogImagePath = `${siteUrl}/api/certificate-image/${encodeURIComponent(referenceCode)}?${new URLSearchParams({
      name: result.fullName ?? "",
      locale,
      issued: issuedDate,
      ...(metaCopy.ogSub ? { sub: metaCopy.ogSub, seal: metaCopy.seal } : {}),
    }).toString()}`;
  }

  return buildMetadata({
    locale,
    path: `certificate/${referenceCode}`,
    title: metaCopy.title,
    description: metaCopy.body,
    noIndex: true,
    ogImagePath,
  });
}

/**
 * Public CTF Completion Certificate + verification page (2026-08-03,
 * founder instruction: "should show ref or QR to authenticate across
 * cyberabeer.com with my sign Dr. Abeer Alshammari"; restyled
 * 2026-08-03 to match the founder-provided certificate reference
 * design -- a framed, ribbon-sealed certificate rather than a plain
 * status card). Deliberately one page for both purposes -- the
 * certificate a learner shares IS the verification page -- reached
 * either by the link itself or by scanning the QR code printed on
 * it, which points back to this exact URL. No login required to
 * view: verifyCertificate (lib/actions/certificate.ts) only ever
 * returns the display-safe fields (name, reference code, issue
 * date), never the owning account's user_id or email, so this is
 * safe to expose to anyone who has the link.
 *
 * 2026-08-04 revision (founder feedback on the live page): the
 * signature block used to sit in the last of three equal-width grid
 * columns, too narrow for "Dr. Abeer Alshammari" in the cursive
 * signature font, so it wrapped onto two lines. The grid now gives
 * that column more room and the name itself no longer wraps. The
 * founder also asked for the CTF ribbon seal to be adjusted rather
 * than removed, so it's sized and spaced a little more generously
 * than the original reference-image proportions. A Share button was
 * also added (previously this page had no share affordance at all),
 * wired the same way as the badge Share buttons on /account: native
 * Web Share with the certificate image attached where supported,
 * falling back to X/LinkedIn/Facebook links that carry this page's
 * new Open Graph image (see app/api/certificate-image/[referenceCode]/route.ts).
 *
 * 2026-08-04 (later, founder feedback: circled the QR code on a live
 * screenshot -- it was rendering as a broken-image icon instead of an
 * actual code, most likely api.qrserver.com being unreachable or
 * blocked from the server). Rather than depend on a third-party QR
 * service for something this decorative, the QR image is removed
 * entirely; the reference code + Share button (which already carries
 * the verification link) are enough to re-verify a certificate. The
 * founder's original "should show ref or QR" instruction is still
 * satisfied via the printed reference code shown in this same strip.
 */
export default async function CertificatePage({
  params,
}: {
  params: Promise<{ locale: string; referenceCode: string }>;
}) {
  const { locale, referenceCode } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  const result = await verifyCertificate(referenceCode);
  const tc = typeCopy(result.certificateType, result.metadata, l);
  const verifyUrl = `${siteUrl}/${l}/certificate/${referenceCode}`;
  const issuedDate = result.issuedAt
    ? new Date(result.issuedAt).toLocaleDateString(l === "ar" ? "ar" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  const imageUrl = result.found
    ? `${siteUrl}/api/certificate-image/${encodeURIComponent(referenceCode)}?${new URLSearchParams({
        name: result.fullName ?? "",
        locale,
        issued: issuedDate,
        ...(tc.ogSub ? { sub: tc.ogSub, seal: tc.seal } : {}),
      }).toString()}`
    : "";
  const shareText = tc.share;

  return (
    <div data-brand="labs" className="mx-auto max-w-3xl px-4 py-16 tablet:px-6">
      {!result.found ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center shadow-sm">
          <ShieldX className="mx-auto h-10 w-10 text-danger-500" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-text-primary">{pick(copy.notFoundTitle, l)}</h1>
          <p className="mt-3 text-text-secondary">{pick(copy.notFoundBody, l)}</p>
          <Link href="/" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">
            {pick(copy.backHome, l)}
          </Link>
        </div>
      ) : (
        <div>
          <div className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success-700">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {pick(copy.validBadge, l)}
          </div>

          {/* Certificate artwork (redesigned 2026-12-10, founder
              instruction): the Canva-designed frame, the recipient's
              name, the unique reference code, the CyberAbeer gold
              stamp and Dr. Abeer Alshammari's signature. The page shows
              the very image that is shared, drawn by
              app/api/certificate-image, so what people see here and in
              a shared post is identical, Arabic included. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            width={1200}
            height={928}
            alt={`${tc.title}: ${result.fullName ?? ""}. ${pick(copy.reference, l)} ${result.referenceCode}. ${pick(copy.issuedOn, l)} ${issuedDate}.`}
            className="h-auto w-full rounded-md shadow-xl"
          />

          <dl className="mx-auto mt-5 grid max-w-xl grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 text-sm tablet:grid-cols-3">
            <div>
              <dt className="text-xs text-text-muted">{l === "ar" ? "اسم الحاصل على الشهادة" : "Awarded to"}</dt>
              <dd className="font-semibold text-text-primary">{result.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">{pick(copy.issuedOn, l)}</dt>
              <dd className="font-semibold text-text-primary">{issuedDate}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">{pick(copy.reference, l)}</dt>
              <dd className="font-mono font-semibold text-text-primary" dir="ltr">{result.referenceCode}</dd>
            </div>
          </dl>

          <div className="mt-4 flex justify-center">
            <a
              href={imageUrl}
              download={`CyberAbeer-certificate-${result.referenceCode}.png`}
              className="text-sm font-medium text-primary hover:underline"
            >
              {l === "ar" ? "تنزيل الشهادة (صورة)" : "Download certificate (image)"}
            </a>
          </div>

          {imageUrl && (
            <CertificateShareButton
              referenceCode={referenceCode}
              shareUrl={verifyUrl}
              shareImageUrl={imageUrl}
              shareText={shareText}
              shareLabel={pick(copy.shareLabel, l)}
              locale={l === "ar" ? "ar" : "en"}
            />
          )}

          <CpeAlignmentCard
            locale={l}
            alignment={result.certificateType === "ai_data_exposure" ? decisionAlignment("ai-data-exposure")! : mergeAlignment(Object.values(ALL_CTF))}
            body={pick(copy.cpeBody, l)}
            className="mt-8 text-start"
          />
          <p className="mx-auto mt-6 max-w-sm text-center text-xs text-text-muted">{pick(copy.verifyNote, l)}</p>
        </div>
      )}
    </div>
  );
}
