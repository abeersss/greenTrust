import type { RecoveryTask } from "./lab-data";

export interface RecoverySlot { id: string; start: number; end: number; crew: 0 | 1; met: boolean }

/**
 * Two crews work through the learner's priority list. Whenever a crew is
 * free it takes the first listed task whose dependencies are finished.
 * Pure function: used live in the browser and again on the server to score.
 */
export function simulateRecovery(order: string[], tasks: RecoveryTask[]): RecoverySlot[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const queue = order.filter((id) => byId.has(id));
  const done = new Map<string, number>();
  const free: [number, number] = [0, 0];
  const slots: RecoverySlot[] = [];
  let guard = 0;
  while (queue.length > 0 && guard++ < 200) {
    const crew: 0 | 1 = free[0] <= free[1] ? 0 : 1;
    const now = free[crew];
    const next = queue.find((id) => byId.get(id)!.needs.every((n) => (done.get(n) ?? Infinity) <= now));
    if (!next) {
      const later = [...done.values(), free[crew === 0 ? 1 : 0]].filter((t) => t > now);
      if (later.length === 0) break;
      free[crew] = Math.min(...later);
      continue;
    }
    const task = byId.get(next)!;
    const end = now + task.hours;
    slots.push({ id: next, start: now, end, crew, met: end <= task.rto });
    done.set(next, end);
    free[crew] = end;
    queue.splice(queue.indexOf(next), 1);
  }
  return slots;
}
