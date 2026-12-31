import { ImageResponse } from "next/og";
import * as React from "react";
import { fetchPublicAsset } from "@/lib/og/public-asset";
import { stampSvgString } from "@/lib/achievements/stamp-geometry";

export const runtime = "edge";

// Dynamic per-badge share image (founder instruction, 2026-08-04:
// "the sharing will be with badge as image in the post"). Redesigned
// 2026-12-10 so the shared picture carries the same CyberAbeer gold
// stamp as the medal in the account page ("<TRACK> · VERIFIED ·
// CYBERABEER.COM"). Consumed as the Open Graph image on
// /[locale]/badge/[badgeKey] and fetched as a PNG by BadgeTile's
// native share. Needs no database access.

async function loadCairo(text: string): Promise<ArrayBuffer | null> {
  // Arabic badge names need a font with Arabic glyphs; fetch a Cairo
  // subset for just this text. Falls back to the default font on error.
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Cairo:wght@700&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

function toBase64(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// Pre-rendered share images (2026-12-10). The OG renderer cannot shape
// Arabic (letters came out unjoined and words reversed), so every known
// badge has a ready-made 1200x630 PNG per language in
// public/badges/share/<key>-<locale>.png, drawn with proper Arabic
// shaping and the CyberAbeer stamp. Unknown keys fall back to the
// dynamic card below.
const STATIC_BADGES = new Set([
  "first_defender", "phishing_hunter", "network_guardian", "soc_responder", "data_guardian", "agent_zero",
  "grc_strategist", "flag_hidden_in_plain_sight", "flag_broken_access_control", "flag_suspicious_log",
  "flag_deleted_file", "flag_caesars_mistake", "flag_weak_key",
]);

export async function GET(request: Request, context: { params: Promise<{ badgeKey: string }> }) {
  const { badgeKey } = await context.params;
  const { searchParams } = new URL(request.url);
  if (STATIC_BADGES.has(badgeKey)) {
    const loc = searchParams.get("locale") === "ar" ? "ar" : "en";
    const res = await fetchPublicAsset(request, `/badges/share/${badgeKey}-${loc}.png`);
    if (res) {
      return new Response(res.body, {
        headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
      });
    }
  }
  const name = (searchParams.get("name")?.trim() || badgeKey).slice(0, 80);
  const number = (searchParams.get("number")?.trim() || "").slice(0, 8);
  const locale = searchParams.get("locale") === "ar" ? "ar" : "en";
  const isCtf = /^ctf/i.test(number) || /ctf/i.test(badgeKey);
  const tagline = locale === "ar" ? "إنجاز موثّق من CyberAbeer" : "Verified achievement";
  const verify = locale === "ar" ? "تحقّق على cyberabeer.com" : "Verify at cyberabeer.com";

  const svg = stampSvgString({ number, arcText: isCtf ? "CYBERABEER CTF" : "CYBERABEER" });
  const stamp = React.createElement("img", {
    src: `data:image/svg+xml;base64,${toBase64(svg)}`,
    width: 300,
    height: 360,
    style: { marginRight: locale === "ar" ? 0 : 70, marginLeft: locale === "ar" ? 70 : 0 },
  });

  const text = React.createElement(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: locale === "ar" ? "flex-end" : "flex-start",
        maxWidth: 640,
        textAlign: locale === "ar" ? "right" : "left",
      },
    },
    React.createElement(
      "div",
      { style: { display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 3, color: "#f4d675" } },
      "CYBERABEER",
    ),
    React.createElement(
      "div",
      { style: { display: "flex", marginTop: 18, fontSize: 60, fontWeight: 700, lineHeight: 1.12, color: "#ffffff" } },
      name,
    ),
    React.createElement(
      "div",
      { style: { display: "flex", marginTop: 22, fontSize: 28, color: "#dbe7ea" } },
      tagline,
    ),
    React.createElement("div", {
      style: { display: "flex", marginTop: 34, width: 120, height: 4, background: "#d4a52c", borderRadius: 2 },
    }),
    React.createElement(
      "div",
      { style: { display: "flex", marginTop: 24, fontSize: 26, fontWeight: 700, color: "#f4d675" } },
      verify,
    ),
  );

  const card = React.createElement(
    "div",
    {
      style: {
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: locale === "ar" ? "row-reverse" : "row",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #08141c 0%, #0f3440 55%, #154d5b 100%)",
        border: "10px solid #d4a52c",
        fontFamily: "Cairo, sans-serif",
      },
    },
    stamp,
    text,
  );

  const font = await loadCairo(`${name}${tagline}${verify}CYBERABEER`);
  return new ImageResponse(card, {
    width: 1200,
    height: 630,
    ...(font ? { fonts: [{ name: "Cairo", data: font, weight: 700 as const, style: "normal" as const }] } : {}),
  });
}
