"use client";

import * as React from "react";

/**
 * Keeps lab progress saved in the browser tied to the account that made
 * it. Lab progress is cached in localStorage, which belongs to the
 * browser, not to a person: without this, a visitor could see (and, once
 * signed in, be credited with) a run finished earlier on the same browser
 * by someone else or before signing in. Rendered before the lab on every
 * lab page; useLayoutEffect runs before the lab's own effects read the
 * cache, so the lab always starts from this account's own state.
 */
const OWNER_KEY = "cyberabeer_lab_owner";
const PREFIXES = ["cyberabeer_challenge_", "cyberabeer:ai-data-exposure:"];

function clearLabCache() {
  const doomed: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && PREFIXES.some((p) => key.startsWith(p))) doomed.push(key);
  }
  doomed.forEach((key) => window.localStorage.removeItem(key));
}

export function LabStorageScope({ userId }: { userId: string | null }) {
  React.useLayoutEffect(() => {
    try {
      const owner = window.localStorage.getItem(OWNER_KEY);
      if (owner !== (userId ?? "")) {
        clearLabCache();
        if (userId) window.localStorage.setItem(OWNER_KEY, userId);
        else window.localStorage.removeItem(OWNER_KEY);
      }
    } catch {
      // Storage can be unavailable (private mode); the lab still works.
    }
  }, [userId]);
  return null;
}
