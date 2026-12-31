/**
 * CPE and certification alignment (Dr. Abeer, 31 Dec 2026: "update all
 * the training, CTF and Labs to CPE ... point CISSP, CISM, CISA content
 * alignment").
 *
 * Rules used here (checked 31 Dec 2026):
 * - ISC2: about one CPE credit per hour; 0.25 steps; Group A = activities
 *   tied to the domains of the credential; members self-report and keep
 *   proof such as certificates (ISC2 CPE Handbook).
 * - ISACA: CPE = hours of active participation, reported in quarter-hour
 *   steps; from 1 Jan 2027 at least 90 of 120 CPEs per cycle must map to
 *   the certification's exam content outline (isaca.org/credentialing).
 * CyberAbeer is NOT an ISC2 or ISACA CPE partner. Nothing here claims
 * approval: learners self-report the time they actually spend. The only
 * fixed number is the instructor-led course length (20 hours, the
 * figure already shown on /labs). Labs have no measured play time, so no
 * CPE number is invented for them.
 *
 * Domain names follow the public exam outlines (CISSP 2024; CISM
 * outline of 3 Nov 2026, same four names; CISA current outline, checked 31 Dec 2026). Alignment = the lab practises content listed
 * in that domain; it is a learning reference, not an exam guarantee.
 */
type L = { en: string; ar: string };

export const CERT_DOMAINS = {
  CISSP: {
    body: "ISC2",
    domains: {
      1: { en: "Security and Risk Management", ar: "الأمن وإدارة المخاطر" },
      2: { en: "Asset Security", ar: "أمن الأصول" },
      3: { en: "Security Architecture and Engineering", ar: "هندسة وبنية الأمن" },
      4: { en: "Communication and Network Security", ar: "أمن الاتصالات والشبكات" },
      5: { en: "Identity and Access Management", ar: "إدارة الهوية والوصول" },
      6: { en: "Security Assessment and Testing", ar: "تقييم الأمن واختباره" },
      7: { en: "Security Operations", ar: "العمليات الأمنية" },
      8: { en: "Software Development Security", ar: "أمن تطوير البرمجيات" },
    } as Record<number, L>,
  },
  CISM: {
    body: "ISACA",
    domains: {
      1: { en: "Information Security Governance", ar: "حوكمة أمن المعلومات" },
      2: { en: "Information Security Risk Management", ar: "إدارة مخاطر أمن المعلومات" },
      3: { en: "Information Security Program", ar: "برنامج أمن المعلومات" },
      4: { en: "Incident Management", ar: "إدارة الحوادث" },
    } as Record<number, L>,
  },
  CISA: {
    body: "ISACA",
    domains: {
      1: { en: "Information Systems Auditing Process", ar: "عملية تدقيق نظم المعلومات" },
      2: { en: "Governance and Management of IT", ar: "حوكمة تقنية المعلومات وإدارتها" },
      3: { en: "Information Systems Acquisition, Development and Implementation", ar: "اقتناء نظم المعلومات وتطويرها وتنفيذها" },
      4: { en: "Information Systems Operations and Business Resilience", ar: "عمليات نظم المعلومات ومرونة الأعمال" },
      5: { en: "Protection of Information Assets", ar: "حماية أصول المعلومات" },
    } as Record<number, L>,
  },
} as const;

export type CertName = keyof typeof CERT_DOMAINS;
export const CERT_NAMES: CertName[] = ["CISSP", "CISM", "CISA"];

export interface CpeActivity {
  title: L;
  href: string;
  group: "decision" | "ctf" | "course";
  CISSP: number[];
  CISM: number[];
  CISA: number[];
}

/** Decision Labs (keys = folder under /challenge). */
const DECISION: Record<string, CpeActivity> = {
  "first-defender": { title: { en: "Phishing Hunter™", ar: "صائد التصيّد™" }, href: "/challenge/first-defender", group: "decision", CISSP: [7, 1], CISM: [3, 4], CISA: [5] },
  "network-guardian": { title: { en: "Network Guardian™", ar: "حارس الشبكة™" }, href: "/challenge/network-guardian", group: "decision", CISSP: [4, 3], CISM: [3], CISA: [5] },
  "data-guardian": { title: { en: "Data Guardian™", ar: "حارس البيانات™" }, href: "/challenge/data-guardian", group: "decision", CISSP: [2], CISM: [3], CISA: [5] },
  "soc-night-shift": { title: { en: "SOC Night Shift™", ar: "مناوبة مركز العمليات الليلية™" }, href: "/challenge/soc-night-shift", group: "decision", CISSP: [7], CISM: [4], CISA: [4] },
  "grcl-innovation": { title: { en: "GRCL: Innovation Under Fire™", ar: "GRCL: الابتكار تحت الضغط™" }, href: "/challenge/grcl-innovation", group: "decision", CISSP: [1], CISM: [1, 2], CISA: [2] },
  "agent-zero": { title: { en: "Agent Zero™", ar: "العميل زيرو™" }, href: "/challenge/agent-zero", group: "decision", CISSP: [5, 1], CISM: [1, 2], CISA: [2, 5] },
  "ai-data-exposure": { title: { en: "AI Data Exposure Challenge", ar: "تحدي تسرّب البيانات إلى الذكاء الاصطناعي" }, href: "/challenge/ai-data-exposure", group: "decision", CISSP: [2], CISM: [3], CISA: [5] },
};

/** CTF challenges (keys = slug under /labs/ctf). */
const CTF: Record<string, CpeActivity> = {
  "web-hidden-in-plain-sight": { title: { en: "Hidden in Plain Sight", ar: "مخفي في العلن" }, href: "/labs/ctf/web-hidden-in-plain-sight", group: "ctf", CISSP: [8, 6], CISM: [3], CISA: [5] },
  "web-broken-access-control": { title: { en: "Broken Access Control", ar: "تحكم وصول مكسور" }, href: "/labs/ctf/web-broken-access-control", group: "ctf", CISSP: [5, 8], CISM: [3], CISA: [5] },
  "forensics-suspicious-log": { title: { en: "Suspicious Log", ar: "سجل مشبوه" }, href: "/labs/ctf/forensics-suspicious-log", group: "ctf", CISSP: [7], CISM: [4], CISA: [4] },
  "forensics-deleted-file": { title: { en: "The Deleted File", ar: "الملف المحذوف" }, href: "/labs/ctf/forensics-deleted-file", group: "ctf", CISSP: [7], CISM: [4], CISA: [4] },
  "crypto-caesars-mistake": { title: { en: "Caesar's Mistake", ar: "خطأ قيصر" }, href: "/labs/ctf/crypto-caesars-mistake", group: "ctf", CISSP: [3], CISM: [3], CISA: [5] },
  "crypto-weak-key": { title: { en: "The Weak Key", ar: "المفتاح الضعيف" }, href: "/labs/ctf/crypto-weak-key", group: "ctf", CISSP: [3], CISM: [3], CISA: [5] },
};

/** Digital Asset Protection course: the five labs, then one entry per day for exercises and assessments. */
const COURSE_LAB_MAP: Record<string, Omit<CpeActivity, "title" | "href" | "group">> = {
  "asset-hunt": { CISSP: [2], CISM: [3], CISA: [5] },
  "risk-board": { CISSP: [1], CISM: [2], CISA: [2] },
  "traffic-detective": { CISSP: [4, 7], CISM: [4], CISA: [4] },
  "access-review": { CISSP: [5], CISM: [3], CISA: [5] },
  "recovery-commander": { CISSP: [7, 1], CISM: [4], CISA: [4] },
};
export const COURSE_DAY_MAP: Record<number, Omit<CpeActivity, "title" | "href" | "group">> = {
  1: { CISSP: [1, 2], CISM: [3], CISA: [5] },
  2: { CISSP: [1], CISM: [2], CISA: [2] },
  3: { CISSP: [3, 4, 5], CISM: [3], CISA: [5] },
  4: { CISSP: [7], CISM: [4], CISA: [4] },
  5: { CISSP: [7, 1], CISM: [4], CISA: [4] },
};
export const COURSE_ALIGNMENT: Omit<CpeActivity, "title" | "href" | "group"> = { CISSP: [1, 2, 3, 4, 5, 7], CISM: [1, 2, 3, 4], CISA: [2, 4, 5] };
/** Instructor-led length, as already published on /labs ("5 days, 20 hours"). */
export const COURSE_HOURS = 20;

export function decisionAlignment(key: string): CpeActivity | undefined {
  return Object.prototype.hasOwnProperty.call(DECISION, key) ? DECISION[key] : undefined;
}
export function ctfAlignment(slug: string): CpeActivity | undefined {
  return Object.prototype.hasOwnProperty.call(CTF, slug) ? CTF[slug] : undefined;
}
/** Course lab or exercise/quiz page: a named lab wins, otherwise the day's alignment. */
export function courseAlignment(lab: string, day: number): Omit<CpeActivity, "title" | "href" | "group"> | undefined {
  if (Object.prototype.hasOwnProperty.call(COURSE_LAB_MAP, lab)) return COURSE_LAB_MAP[lab];
  return COURSE_DAY_MAP[day];
}

export const ALL_DECISION = DECISION;
export const ALL_CTF = CTF;

/** Union of domains across several activities, sorted (for certificates). */
export function mergeAlignment(items: Omit<CpeActivity, "title" | "href" | "group">[]) {
  const out = { CISSP: new Set<number>(), CISM: new Set<number>(), CISA: new Set<number>() };
  for (const a of items) for (const c of CERT_NAMES) a[c].forEach((d) => out[c].add(d));
  return { CISSP: [...out.CISSP].sort(), CISM: [...out.CISM].sort(), CISA: [...out.CISA].sort() };
}

/** challenges.key (attempts / sessions) -> activity, for "My CPE record" on /account. */
const CHALLENGE_KEY_TO_DECISION: Record<string, string> = {
  first_defender_spot_the_phish: "first-defender",
  network_defense_build_the_shield: "network-guardian",
  data_guardian_classify_and_protect: "data-guardian",
  soc_alert_triage_shift_one: "soc-night-shift",
  grcl_innovation_under_fire: "grcl-innovation",
  agent_zero_ai_trust_officer: "agent-zero",
  ai_data_exposure_redact_before_send: "ai-data-exposure",
};
export function activityForChallengeKey(key: string): CpeActivity | undefined {
  if (Object.prototype.hasOwnProperty.call(CHALLENGE_KEY_TO_DECISION, key)) return decisionAlignment(CHALLENGE_KEY_TO_DECISION[key]!);
  if (key.startsWith("ctf_")) return ctfAlignment(key.slice(4).replace(/_/g, "-"));
  return undefined;
}
