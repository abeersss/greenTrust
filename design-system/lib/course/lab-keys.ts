import "server-only";
import { createDecipheriv } from "node:crypto";
import { gunzipSync } from "node:zlib";
import type { Bi } from "./dap-course";
import { SEALED_KEY } from "./lab-keys.enc";

/**
 * Answer key for the course labs and daily assessments. This repository is
 * public, so the key is stored encrypted (lab-keys.enc.ts) and opened with the
 * private server setting COURSE_KEY_SECRET. Without that setting the pages
 * still open and scoring answers 503.
 */
export interface CourseKeys {
  hunt: { assets: string[]; unowned: string[] };
  risk: { l: number; i: number; owner: string; why: Bi }[];
  traffic: { id: string; a: string[]; why: Bi }[];
  access: { decision: string; why: Bi }[];
  quiz: Record<string, { a: number; why: Bi }[]>;
}
let cached: CourseKeys | null = null;

export function courseKeys(): CourseKeys | null {
  if (cached) return cached;
  const secret = process.env.COURSE_KEY_SECRET?.trim();
  if (!secret) return null;
  try {
    const raw = Buffer.from(SEALED_KEY, "base64");
    const d = createDecipheriv("aes-256-gcm", Buffer.from(secret, "hex"), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(-16));
    const text = gunzipSync(Buffer.concat([d.update(raw.subarray(12, -16)), d.final()])).toString("utf8");
    cached = JSON.parse(text) as CourseKeys;
  } catch {
    console.error("COURSE_KEY_SECRET is set but the answer key could not be opened");
  }
  return cached;
}
