import * as React from "react";
import { STAMP_CX, STAMP_CY, ringPath, ringText, scallopPoints } from "@/lib/achievements/stamp-geometry";

export interface AchievementMedalProps {
  /** Two-digit achievement number, e.g. "01", for Labs medals -- or a
   * short CTF label like "CTF 1" for the CTF track. Font size shrinks
   * automatically for longer strings. */
  number: string;
  /** Central symbol. Keep it a single simple glyph -- it renders at
   * roughly 22x22 inside the medal's navy centre. */
  symbol: React.ReactNode;
  locked: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  /** Track name printed first in the stamp's ring text. Defaults to
   * "CYBERABEER" for the Labs track; the CTF track passes
   * "CYBERABEER CTF". */
  arcText?: string;
}

const SIZE_PX: Record<NonNullable<AchievementMedalProps["size"]>, number> = {
  sm: 64,
  md: 96,
  lg: 136,
  xl: 184,
};

/**
 * The CyberAbeer medal (redesigned 2026-12-10, founder instruction:
 * badges and medals must carry the same professional gold stamp as the
 * certificates). One consistent shape for every achievement: a
 * scalloped gold seal whose ring reads "<TRACK> · VERIFIED ·
 * CYBERABEER.COM", a navy centre with the achievement's symbol and
 * number, and a navy-and-gold ribbon. Only the number, symbol, track
 * text and locked/gold state change. The share image
 * (app/api/badge-image) draws the same stamp from the same geometry.
 */
export function AchievementMedal({ number, symbol, locked, size = "md", className, arcText = "CYBERABEER" }: AchievementMedalProps) {
  const px = SIZE_PX[size];
  const uid = React.useId().replace(/:/g, "");
  const numberFontSize = number.length <= 2 ? 15 : number.length <= 4 ? 12 : 9.5;
  const ink = locked ? "#3f4b57" : "#3d2a05";
  const line = locked ? "#ffffff" : "#fff4c9";

  return (
    <svg
      viewBox="0 0 100 120"
      width={px}
      height={(px * 120) / 100}
      className={className}
      role="img"
      aria-label={
        locked
          ? `CyberAbeer achievement ${number}, locked`
          : `CyberAbeer verified achievement ${number}. cyberabeer.com`
      }
    >
      <defs>
        <radialGradient id={`${uid}-gold`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fbe7a1" />
          <stop offset="45%" stopColor="#d4a52c" />
          <stop offset="100%" stopColor="#8a6212" />
        </radialGradient>
        <radialGradient id={`${uid}-locked`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#e4e8ec" />
          <stop offset="60%" stopColor="#c2c9d1" />
          <stop offset="100%" stopColor="#8f99a5" />
        </radialGradient>
        <path id={`${uid}-ring`} d={ringPath()} fill="none" />
      </defs>

      {/* Ribbon: navy outer tails, gold centre tail */}
      <path d="M30 74 L30 117 L42 109 L42 74 Z" fill={locked ? "#8f99a5" : "#0f4c5c"} opacity={locked ? 0.55 : 1} />
      <path d="M70 74 L70 117 L58 109 L58 74 Z" fill={locked ? "#8f99a5" : "#0f4c5c"} opacity={locked ? 0.55 : 1} />
      <path
        d="M36 74 L36 113 L50 104 L64 113 L64 74 Z"
        fill={locked ? "#b6bec7" : "#c9a227"}
        stroke={locked ? "#71808f" : "#7a5f0d"}
        strokeWidth="0.8"
        opacity={locked ? 0.6 : 1}
      />

      {/* Scalloped seal */}
      <polygon
        points={scallopPoints()}
        fill={locked ? `url(#${uid}-locked)` : `url(#${uid}-gold)`}
        stroke={locked ? "#71808f" : "#7a5f0d"}
        strokeWidth="0.8"
      />
      <circle cx={STAMP_CX} cy={STAMP_CY} r="40" fill="none" stroke={line} strokeOpacity="0.75" strokeWidth="0.8" />
      <circle cx={STAMP_CX} cy={STAMP_CY} r="31" fill="none" stroke={line} strokeOpacity="0.75" strokeWidth="0.8" />
      <text fill={ink} fontSize="5.6" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif">
        <textPath href={`#${uid}-ring`} startOffset="0" textLength={216} lengthAdjust="spacing">
          {ringText(arcText)}
        </textPath>
      </text>

      {/* Navy centre with the achievement's symbol and number */}
      <circle cx={STAMP_CX} cy={STAMP_CY} r="27" fill={locked ? "#3f4b57" : "#0f4c5c"} stroke={locked ? "#c2c9d1" : "#f4d675"} strokeWidth="1" />
      <g transform={`translate(${STAMP_CX} ${STAMP_CY - 7})`} color={locked ? "#c2c9d1" : "#f4d675"}>
        <g transform="translate(-11 -11)" style={{ color: "inherit" }}>
          {symbol}
        </g>
      </g>
      <text
        x={STAMP_CX}
        y={STAMP_CY + 17}
        textAnchor="middle"
        fontSize={numberFontSize}
        fontWeight="800"
        fill={locked ? "#eef0f2" : "#ffffff"}
        fontFamily="Arial, Helvetica, sans-serif"
      >
        {number}
      </text>

      {locked && (
        <g transform={`translate(${STAMP_CX} ${STAMP_CY})`}>
          <circle r="10" fill="#566573" opacity="0.92" />
          <rect x="-5" y="-1" width="10" height="8" rx="1.5" fill="#eef0f2" />
          <path d="M-3 -1 V-4 A3 3 0 0 1 3 -4 V-1" fill="none" stroke="#eef0f2" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}
