"use client";

import { m } from "framer-motion";

type Anim = Record<string, unknown>;
import { useMotionContext } from "@/components/motion";

/**
 * Explanatory graphics for the home page (15 Dec 2026). Each one shows
 * what the product next to it does, in a single glance, and animates
 * once when it scrolls into view. All vector, brand colours only.
 */

const GOLD = "#d4a52c";
const TEAL = "#2f8a9c";
const TEAL_LIGHT = "#5fb3c2";

function useDraw() {
  const { prefersReducedMotion } = useMotionContext();
  return (delay = 0, duration = 1.2): Anim =>
    prefersReducedMotion
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          whileInView: { pathLength: 1, opacity: 1 },
          transition: { duration, delay, ease: [0.16, 1, 0.3, 1] as const },
          viewport: { once: true, amount: 0.4 },
        };
}

function usePop() {
  const { prefersReducedMotion } = useMotionContext();
  return (delay = 0): Anim =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, scale: 0.6 },
          whileInView: { opacity: 1, scale: 1 },
          transition: { duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] as const },
          viewport: { once: true, amount: 0.4 },
        };
}

function useFade() {
  const { prefersReducedMotion } = useMotionContext();
  return (delay = 0): Anim =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0 },
          whileInView: { opacity: 1 },
          transition: { duration: 0.6, delay },
          viewport: { once: true, amount: 0.4 },
        };
}

/** A small light travelling along a path forever (only when motion is allowed). */
function Travel({ d, color, dur, begin = 0, r = 3 }: { d: string; color: string; dur: number; begin?: number; r?: number }) {
  const { prefersReducedMotion } = useMotionContext();
  if (prefersReducedMotion) return null;
  return (
    <circle r={r} fill={color} opacity="0">
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.8;1" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
    </circle>
  );
}

/**
 * A ring that gently breathes around a point. Uses SVG's own animation
 * (radius and opacity) instead of a CSS scale, because Safari on iPhone
 * scales SVG circles from the wrong origin and the ring drifted away
 * from its badge (16 Dec 2026). Nothing is drawn under reduced motion.
 */
function Breathe({ cx, cy, r, color, width = 2 }: { cx: number; cy: number; r: number; color: string; width?: number }) {
  const { prefersReducedMotion } = useMotionContext();
  if (prefersReducedMotion) return null;
  return (
    <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={width} opacity="0.25">
      <animate attributeName="r" values={`${r};${r * 1.08};${r}`} dur="3.6s" repeatCount="indefinite" />
      <animate attributeName="opacity" values="0.25;0.6;0.25" dur="3.6s" repeatCount="indefinite" />
    </circle>
  );
}

/** GreenTrust AI: AI agents and vendors flowing into one governed core. */
export function GovernanceGraphic() {
  const draw = useDraw();
  const pop = usePop();
  const nodes = [
    { x: 70, y: 60 },
    { x: 70, y: 150 },
    { x: 70, y: 240 },
    { x: 330, y: 80 },
    { x: 330, y: 220 },
  ];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
      {nodes.map((n, i) => (
        <m.path
          key={`l${i}`}
          d={`M${n.x} ${n.y} C ${(n.x + 200) / 2} ${n.y}, ${(n.x + 200) / 2} 150, 200 150`}
          fill="none"
          stroke={i < 3 ? TEAL_LIGHT : GOLD}
          strokeOpacity="0.7"
          strokeWidth="1.5"
          {...draw(0.15 * i)}
        />
      ))}
      {nodes.map((n, i) => (
        <Travel
          key={`t${i}`}
          d={`M${n.x} ${n.y} C ${(n.x + 200) / 2} ${n.y}, ${(n.x + 200) / 2} 150, 200 150`}
          color={i < 3 ? TEAL_LIGHT : GOLD}
          dur={3.2}
          begin={1.6 + 0.6 * i}
        />
      ))}
      {nodes.map((n, i) => (
        <m.g key={`n${i}`} {...pop(0.2 + 0.1 * i)} style={{ transformOrigin: `${n.x}px ${n.y}px` }}>
          <rect x={n.x - 22} y={n.y - 16} width="44" height="32" rx="9" fill="#0f2f3b" stroke={i < 3 ? TEAL : GOLD} strokeOpacity="0.8" />
          <circle cx={n.x - 8} cy={n.y} r="4" fill={i < 3 ? TEAL_LIGHT : GOLD} />
          <rect x={n.x - 1} y={n.y - 3} width="14" height="6" rx="3" fill="#ffffff" fillOpacity="0.35" />
        </m.g>
      ))}
      <m.g {...pop(0.9)} style={{ transformOrigin: "200px 150px" }}>
        <circle cx="200" cy="150" r="46" fill="#0b2530" stroke={GOLD} strokeWidth="2" />
        <circle cx="200" cy="150" r="58" fill="none" stroke={GOLD} strokeOpacity="0.25" />
        <Breathe cx={200} cy={150} r={66} color={GOLD} width={1} />
        <path d="M200 124 L222 133 C222 133 223 156 216 166 C210 175 200 181 200 181 C200 181 190 175 184 166 C177 156 178 133 178 133 Z" fill="none" stroke={GOLD} strokeWidth="2.5" />
        <path d="M190 152 L198 160 L212 143" fill="none" stroke={TEAL_LIGHT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </m.g>
    </svg>
  );
}

/** SiteScore: a grade dial that sweeps up to an A. */
export function SiteScoreDial() {
  const draw = useDraw();
  const pop = usePop();
  return (
    <svg viewBox="0 0 300 190" className="h-full w-full" aria-hidden="true">
      <path d="M40 160 A110 110 0 0 1 260 160" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="18" strokeLinecap="round" />
      <defs>
        <linearGradient id="dial" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#c0503a" />
          <stop offset="45%" stopColor={GOLD} />
          <stop offset="100%" stopColor="#3fae7a" />
        </linearGradient>
      </defs>
      <m.path d="M40 160 A110 110 0 0 1 248 128" fill="none" stroke="url(#dial)" strokeWidth="18" strokeLinecap="round" {...draw(0.1, 1.6)} />
      <Travel d="M40 160 A110 110 0 0 1 248 128" color="#ffffff" dur={4} begin={2} r={4} />
      <m.text x="150" y="150" textAnchor="middle" fontSize="64" fontWeight="800" fill="#ffffff" {...pop(1.3)} style={{ transformOrigin: "150px 130px" }}>
        A
      </m.text>
      {[0, 1, 2, 3].map((i) => (
        <m.rect key={i} x={86 + i * 34} y="170" width="26" height="6" rx="3" fill={i < 3 ? "#3fae7a" : GOLD} {...pop(1.5 + 0.08 * i)} />
      ))}
    </svg>
  );
}

/** Classification Companion: files get a level, each backed by a policy clause. */
export function ClassificationGraphic() {
  const pop = usePop();
  const fade = useFade();
  const draw = useDraw();
  const rows = [
    { y: 46, color: "#3fae7a", w: 70 },
    { y: 100, color: GOLD, w: 90 },
    { y: 154, color: "#c0503a", w: 110 },
  ];
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
      {rows.map((r, i) => (
        <g key={i}>
          <m.g {...pop(0.15 * i)} style={{ transformOrigin: `60px ${r.y}px` }}>
            <rect x="24" y={r.y - 20} width="72" height="40" rx="8" fill="#ffffff" stroke="#d7e3e1" />
            <rect x="34" y={r.y - 9} width="40" height="4" rx="2" fill="#9fb4b8" />
            <rect x="34" y={r.y + 1} width="30" height="4" rx="2" fill="#c9d6d8" />
            <path d={`M82 ${r.y - 20} L96 ${r.y - 6} L82 ${r.y - 6} Z`} fill="#e7efee" />
          </m.g>
          <m.g {...fade(0.3 + 0.15 * i)}>
            <path d={`M100 ${r.y} L170 ${r.y}`} stroke={TEAL} strokeWidth="1.5" strokeDasharray="4 4" className="home-dash" />
          </m.g>
          <m.g {...pop(0.7 + 0.15 * i)} style={{ transformOrigin: `${180 + r.w / 2}px ${r.y}px` }}>
            <rect x="176" y={r.y - 14} width={r.w} height="28" rx="14" fill={r.color} fillOpacity="0.15" stroke={r.color} />
            <circle cx="192" cy={r.y} r="5" fill={r.color} />
            <rect x="204" y={r.y - 3} width={r.w - 40} height="6" rx="3" fill={r.color} fillOpacity="0.6" />
          </m.g>
        </g>
      ))}
      <rect x="20" y="20" width="80" height="3" rx="1.5" fill={TEAL} fillOpacity="0.55" className="home-scan" />
      <m.path d="M296 40 L296 160" stroke="#0f4c5c" strokeOpacity="0.4" strokeWidth="2" {...draw(1.2, 0.8)} />
    </svg>
  );
}

/** Labs: a progress path from first lab to badge. */
export function LabsPathGraphic() {
  const draw = useDraw();
  const pop = usePop();
  const steps = [40, 120, 200, 280];
  return (
    <svg viewBox="0 0 340 120" className="h-full w-full" aria-hidden="true">
      <m.path d="M40 70 C 80 20, 100 120, 140 70 S 220 20, 280 70" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" {...draw(0.1, 1.4)} />
      <Travel d="M40 70 C 80 20, 100 120, 140 70 S 220 20, 280 70" color="#fff5d6" dur={3.6} begin={1.8} r={4} />
      {steps.map((x, i) => (
        <m.g key={x} {...pop(0.3 + 0.25 * i)} style={{ transformOrigin: `${x}px 70px` }}>
          {i === 3 && <Breathe cx={x} cy={70} r={27} color={GOLD} />}
          <circle cx={x} cy="70" r={i === 3 ? 20 : 13} fill={i === 3 ? GOLD : "#0b2530"} stroke={GOLD} strokeWidth="2" />
          {i === 3 ? (
            <path d={`M${x - 7} 70 L${x - 2} 75 L${x + 8} 63`} fill="none" stroke="#0b2530" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <circle cx={x} cy="70" r="4" fill={TEAL_LIGHT} />
          )}
        </m.g>
      ))}
    </svg>
  );
}
