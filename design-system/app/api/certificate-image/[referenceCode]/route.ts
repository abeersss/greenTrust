import { ImageResponse } from "next/og";
import * as React from "react";

export const runtime = "edge";

// Dynamic certificate share image (founder instruction, 2026-08-04:
// "make sharing for certificate as an image post with link to
// site"). Mirrors app/api/badge-image/[badgeKey]/route.ts's approach
// -- a 1200x630 OG-ready card built purely from query params, no
// database access needed -- but themed to match the certificate
// artwork's green/gold palette instead of the badge medal card's
// dark blue. Consumed two ways: (1) as the Open Graph/Twitter image
// on /[locale]/certificate/[referenceCode], so link-preview scrapers
// on X, LinkedIn, and Facebook show the real certificate; (2)
// fetched directly as a PNG blob by CertificateShareButton's native
// Web Share (navigator.share with files) on devices that support
// attaching an actual image to the share sheet. Lives under
// app/api/ (not app/[locale]/) so next-intl's locale-prefix
// middleware never intercepts it -- the same fix already applied to
// app/api/badge-image/[badgeKey]/route.ts after it 404'd at
// /[locale]/badge-image.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim() || "CyberAbeer Learner";
  const locale = searchParams.get("locale") === "ar" ? "ar" : "en";
  const issued = searchParams.get("issued")?.trim() || "";

  const brand = locale === "ar" ? "سايبر أبير" : "CyberAbeer";
  const heading = locale === "ar" ? "شهادة إنجاز" : "Certificate of Achievement";
  // 2026-12-05: other certificate types (AI Data Exposure) pass their
  // own one-line achievement and seal label; the CTF wording stays the default.
  const sub =
    searchParams.get("sub")?.trim().slice(0, 160) ||
    (locale === "ar"
      ? "أتمّ جميع تحديات CyberAbeer الستة من نوع Capture the Flag"
      : "Completed all six CyberAbeer Capture-the-Flag challenges");
  const sealLabel = searchParams.get("seal")?.trim().slice(0, 24) || (locale === "ar" ? "تحديات CTF" : "CTF COMPLETE");

  // CyberAbeer gold stamp, drawn with plain boxes (no SVG textPath in
  // the OG renderer): achievement in the centre, cyberabeer.com below.
  const seal = React.createElement(
    "div",
    {
      style: {
        position: "absolute",
        right: 70,
        bottom: 60,
        width: 170,
        height: 170,
        borderRadius: 85,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(circle at 38% 32%, #fbe7a1 0%, #d4a52c 45%, #8a6212 100%)",
        border: "6px solid #f5d77a",
        color: "#3d2a05",
        textAlign: "center",
      },
    },
    React.createElement("div", { style: { display: "flex", fontSize: 13, fontWeight: 700, letterSpacing: 2 } }, "CYBERABEER"),
    React.createElement("div", { style: { display: "flex", fontSize: 19, fontWeight: 800, marginTop: 6, maxWidth: 140, justifyContent: "center" } }, sealLabel),
    React.createElement("div", { style: { display: "flex", fontSize: 12, fontWeight: 700, marginTop: 6 } }, "cyberabeer.com"),
  );

  const headingLine = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        fontSize: 30,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: 3,
        color: "#facc15",
      },
    },
    heading,
  );

  const nameLine = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        fontSize: 60,
        fontWeight: 700,
        marginTop: 22,
        textAlign: "center",
        maxWidth: 1000,
      },
    },
    name,
  );

  const subLine = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        marginTop: 20,
        fontSize: 22,
        opacity: 0.85,
        textAlign: "center",
        maxWidth: 860,
      },
    },
    sub,
  );

  const footerLine = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        marginTop: 44,
        fontSize: 24,
        fontWeight: 600,
        letterSpacing: 1,
        opacity: 0.9,
      },
    },
    issued ? `${brand}  ·  ${issued}` : brand,
  );

  const card = React.createElement(
    "div",
    {
      style: {
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #052e1a 0%, #0d4429 55%, #0f5c33 100%)",
        fontFamily: "sans-serif",
        color: "#f8fafc",
        position: "relative",
      },
    },
    seal,
    headingLine,
    nameLine,
    subLine,
    footerLine,
  );

  return new ImageResponse(card, { width: 1200, height: 630 });
}
