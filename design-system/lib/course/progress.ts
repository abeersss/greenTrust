/** Course progress lives in this browser. The key prefix is one that LabStorageScope clears when the account changes. */
const KEY = "cyberabeer_challenge_course_dap";
export type CourseProgress = Record<string, number>;

export function readProgress(): CourseProgress {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? (v as CourseProgress) : {};
  } catch {
    return {};
  }
}

/** Stores the best value for an item: 1 for a download or visit, 0-100 for a scored lab. */
export function saveProgress(id: string, value: number): CourseProgress {
  const next = readProgress();
  next[id] = Math.max(next[id] ?? 0, value);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode: progress simply is not kept.
  }
  return next;
}
