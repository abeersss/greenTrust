import { ImageResponse } from "next/og";
import * as React from "react";
import { arabicVisual } from "@/lib/og/arabic-visual";
import { stampSvgString } from "@/lib/achievements/stamp-geometry";
import { fetchPublicAsset } from "@/lib/og/public-asset";

export const runtime = "edge";

// Certificate share image (redesigned 2026-12-10, founder instruction):
// the Canva-designed navy-and-gold frame, the recipient's name, the
// achievement, the issue date, the unique reference code, the
// CyberAbeer gold stamp and Dr. Abeer Alshammari's own signature.
// Arabic is drawn with real letter joining and right-to-left order
// (lib/og/arabic-visual.ts + the Cairo build in public/fonts), which
// the OG renderer cannot do on its own. Consumed as the Open Graph
// image of /[locale]/certificate/[referenceCode] and as the PNG that
// CertificateShareButton attaches to native shares.

const W = 1200;
const H = 928;

function toBase64(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

async function asset(request: Request, path: string) {
  const res = await fetchPublicAsset(request, path);
  return res ? res.arrayBuffer() : null;
}

function bufToDataUrl(buf: ArrayBuffer, mime: string) {
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (const b of bytes) bin += String.fromCharCode(b);
  return `data:${mime};base64,${btoa(bin)}`;
}

const h = React.createElement;

export async function GET(request: Request, context: { params: Promise<{ referenceCode: string }> }) {
  const { referenceCode } = await context.params;
  const { searchParams } = new URL(request.url);
  const ar = searchParams.get("locale") === "ar";
  const name = (searchParams.get("name")?.trim() || "").slice(0, 60);
  const issued = (searchParams.get("issued")?.trim() || "").slice(0, 40);
  const ref = referenceCode.slice(0, 24).toUpperCase();
  const isAi = Boolean(searchParams.get("sub"));
  const T = (en: string, arText: string) => (ar ? arabicVisual(arText) : en);

  const heading = T("Certificate of Achievement", "شهادة إنجاز");
  const presented = T("This certificate is proudly presented to", "تُمنح هذه الشهادة بكل فخر إلى");
  const sub = isAi
    ? T("for completing the AI Data Exposure Challenge with zero secrets leaked", "لإتمام تحدي تسرّب البيانات إلى الذكاء الاصطناعي دون تسريب أي سر")
    : T("for completing all six CyberAbeer Capture-the-Flag challenges", "لإتمام جميع تحديات CyberAbeer الستة من نوع Capture the Flag");
  const issuedLabel = T("Issued", "تاريخ الإصدار");
  const refLabel = T("Reference", "الرقم المرجعي");
  const signer = T("Dr. Abeer Alshammari", "د. عبير الشمري");
  const signerTitle = T("Founder & Lead Instructor, CyberAbeer", "المؤسِّسة والمدرّبة الرئيسية، CyberAbeer");
  const verify = T("Verify at cyberabeer.com", "تحقّق على cyberabeer.com");
  const nameShown = ar ? arabicVisual(name) : name;
  const issuedShown = ar ? arabicVisual(issued) : issued;

  const [frame, signature, f700, f800] = await Promise.all([
    asset(request, "/certificates/frame.jpg"),
    asset(request, "/certificates/signature.png"),
    asset(request, "/fonts/og-cairo-700.ttf"),
    asset(request, "/fonts/og-cairo-800.ttf"),
  ]);

  const navy = "#0b2530";
  const gold = "#b8891c";
  const line = (text: string, style: React.CSSProperties) =>
    h("div", { style: { display: "flex", whiteSpace: "nowrap", justifyContent: "center", ...style } }, text);

  const stamp = h("img", {
    src: `data:image/svg+xml;base64,${toBase64(stampSvgString({ number: isAi ? "AI" : "CTF", arcText: "CYBERABEER" }))}`,
    width: 150,
    height: 180,
  });

  const leftCol = h(
    "div",
    { style: { display: "flex", flexDirection: "column", alignItems: ar ? "flex-end" : "flex-start", width: 330 } },
    line(issuedLabel, { fontSize: 17, color: "#5b6b72", justifyContent: "flex-start" }),
    line(issuedShown, { fontSize: 22, fontWeight: 800, color: navy, justifyContent: "flex-start" }),
    line(refLabel, { fontSize: 17, color: "#5b6b72", marginTop: 10, justifyContent: "flex-start" }),
    line(ref, { fontSize: 24, fontWeight: 800, color: navy, letterSpacing: 2, justifyContent: "flex-start" }),
  );
  const rightCol = h(
    "div",
    { style: { display: "flex", flexDirection: "column", alignItems: "center", width: 330 } },
    signature
      ? h("img", { src: bufToDataUrl(signature, "image/png"), width: 150, height: 91 })
      : h("div", { style: { display: "flex", height: 91 } }),
    h("div", { style: { display: "flex", width: 240, height: 2, background: navy, opacity: 0.5, marginTop: 4 } }),
    line(signer, { fontSize: 22, fontWeight: 800, color: navy, marginTop: 6 }),
    line(signerTitle, { fontSize: 16, color: "#5b6b72" }),
  );

  const content = h(
    "div",
    {
      style: {
        position: "absolute",
        top: 0,
        left: 0,
        width: W,
        height: H,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "110px 140px 92px",
        fontFamily: "Cairo",
      },
    },
    line("CYBERABEER", { fontSize: 22, fontWeight: 800, letterSpacing: 8, color: gold }),
    line(heading, { fontSize: ar ? 58 : 52, fontWeight: 800, color: navy, marginTop: 6 }),
    h("div", { style: { display: "flex", width: 160, height: 3, background: gold, marginTop: 6 } }),
    line(presented, { fontSize: 22, color: "#4a5a61", marginTop: 26 }),
    line(nameShown || T("CyberAbeer Learner", "متعلّم CyberAbeer"), {
      fontSize: nameShown.length > 28 ? 46 : 60,
      fontWeight: 800,
      color: "#0f4c5c",
      marginTop: 4,
    }),
    line(sub, { fontSize: 22, color: "#33444b", marginTop: 8 }),
    h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: ar ? "row-reverse" : "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          width: "100%",
          marginTop: "auto",
        },
      },
      leftCol,
      stamp,
      rightCol,
    ),
    line(verify, { fontSize: 16, fontWeight: 700, color: gold, marginTop: 8 }),
  );

  const card = h(
    "div",
    { style: { position: "relative", width: W, height: H, display: "flex", background: "#fbf8ef" } },
    frame ? h("img", { src: bufToDataUrl(frame, "image/jpeg"), width: W, height: H, style: { position: "absolute", top: 0, left: 0 } }) : null,
    content,
  );

  const fonts = [
    ...(f700 ? [{ name: "Cairo", data: f700, weight: 700 as const, style: "normal" as const }] : []),
    ...(f800 ? [{ name: "Cairo", data: f800, weight: 800 as const, style: "normal" as const }] : []),
  ];
  return new ImageResponse(card, { width: W, height: H, ...(fonts.length ? { fonts } : {}) });
}
