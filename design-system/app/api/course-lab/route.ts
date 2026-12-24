import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { courseKeys, type CourseKeys } from "@/lib/course/lab-keys";
import { RECOVERY } from "@/lib/course/lab-data";
import { simulateRecovery } from "@/lib/course/recovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scores the five course labs and the daily assessments. Answers stay on
 * the server and out of this public repository (see lib/course/lab-keys.ts).
 * Members only, like every other lab.
 */
type Item = { id: string; ok: boolean; note?: { en: string; ar: string } };
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const strs = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))].slice(0, 40) : []);
const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

function score(lab: string, a: Record<string, unknown>, K: CourseKeys): { score: number; items: Item[] } | null {
  if (lab === "asset-hunt") {
    const found = strs(a.found);
    const starred = strs(a.starred);
    const items = K.hunt.assets.map((id) => ({ id, ok: found.includes(id) && K.hunt.unowned.includes(id) === starred.includes(id) }));
    const wrong = found.filter((id) => !K.hunt.assets.includes(id));
    const pts =
      K.hunt.assets.filter((id) => found.includes(id)).length * 7 +
      K.hunt.unowned.filter((id) => starred.includes(id) && found.includes(id)).length * 8 -
      wrong.length * 3 -
      starred.filter((id) => !K.hunt.unowned.includes(id)).length * 3;
    return { score: clamp(pts), items: [...items, ...wrong.map((id) => ({ id, ok: false }))] };
  }
  if (lab === "risk-board") {
    const rows = Array.isArray(a.rows) ? a.rows : [];
    const level = (n: number) => (n >= 20 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : 1);
    let pts = 0;
    const items = K.risk.map((k, i) => {
      const r = obj(rows[i]);
      const l = Number(r.l);
      const im = Number(r.i);
      const near = Math.abs(l - k.l) <= 1 && Math.abs(im - k.i) <= 1;
      const levelOk = level(l * im) === level(k.l * k.i);
      const ownerOk = r.owner === k.owner;
      pts += (levelOk ? 6 : near ? 3 : 0) + (near ? 2.5 : 0) + (ownerOk ? 4 : 0);
      return { id: String(i), ok: levelOk && ownerOk, note: { en: `${k.l} × ${k.i} = ${k.l * k.i}. ${k.why.en}`, ar: `${k.l} × ${k.i} = ${k.l * k.i}. ${k.why.ar}` } };
    });
    return { score: clamp(pts), items };
  }
  if (lab === "traffic-detective") {
    const ports = (norm(a.ports).match(/\d+/g) ?? []).map(Number).sort((x, y) => x - y).join(",");
    const given: Record<string, string[]> = { user: [norm(a.user)], scanner: [norm(a.scanner), norm(a.count)], ports: [ports], beacon: [norm(a.beacon)] };
    const items: Item[] = K.traffic.map((k) => ({ id: k.id, ok: k.a.every((v, i) => given[k.id]?.[i] === v), note: k.why }));
    return { score: items.filter((i) => i.ok).length * 25, items };
  }
  if (lab === "access-review") {
    const d = Array.isArray(a.decisions) ? a.decisions : [];
    const items = K.access.map((k, i) => ({ id: String(i), ok: d[i] === k.decision, note: k.why }));
    return { score: clamp(items.filter((i) => i.ok).length * 12.5), items };
  }
  if (lab === "recovery-commander") {
    const slots = simulateRecovery(strs(a.order), RECOVERY);
    const items = RECOVERY.map((t) => ({ id: t.id, ok: slots.find((s) => s.id === t.id)?.met ?? false }));
    return { score: clamp(100 - items.filter((i) => !i.ok).length * 15), items };
  }
  const quiz = Object.prototype.hasOwnProperty.call(K.quiz, lab) ? K.quiz[lab] : undefined;
  if (quiz) {
    const picks = Array.isArray(a.picks) ? a.picks : [];
    const items = quiz.map((k, i) => ({ id: String(i), ok: picks[i] === k.a, note: k.why }));
    return { score: clamp((items.filter((i) => i.ok).length / quiz.length) * 100), items };
  }
  return null;
}

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "login_required" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = obj(await req.json());
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const keys = courseKeys();
  if (!keys) return NextResponse.json({ error: "not_ready" }, { status: 503 });
  const result = score(String(body.lab ?? ""), obj(body.answers), keys);
  if (!result) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
