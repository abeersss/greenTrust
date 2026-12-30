/**
 * Same-site return paths after sign-up / log in (task 37, 29 Dec 2026).
 *
 * The lab login gate sends visitors to /register?next=/<locale>/challenge/...
 * Registration itself is unchanged: Supabase emails a confirmation link
 * that opens /login (buildEmailRedirectTo). To bring the new learner back
 * to the lab they wanted, the register form remembers the path in this
 * browser, and the login form uses it once when there is no ?next=.
 * Nothing leaves the browser; no auth logic changes.
 */
const KEY = "cyberabeer:return-after-login";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Only plain same-origin paths (same rule the login form already used). */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  if (value.length > 300) return null;
  return value;
}

export function rememberReturnPath(path: string | null | undefined): void {
  const safe = safeReturnPath(path);
  if (!safe) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ path: safe, at: Date.now() }));
  } catch {
    // Storage can be blocked (private mode, embedded views): the learner
    // simply lands on /account after logging in, as before.
  }
}

/** Reads and clears the remembered path (single use). */
export function takeRememberedReturnPath(): string | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    window.localStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as { path?: unknown; at?: unknown };
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > MAX_AGE_MS) return null;
    return safeReturnPath(typeof parsed.path === "string" ? parsed.path : null);
  } catch {
    return null;
  }
}
