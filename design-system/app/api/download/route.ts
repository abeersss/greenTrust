import { NextResponse, type NextRequest } from "next/server";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Members-only downloads (16 Dec 2026, founder instruction: no tool,
 * even a free one, downloads without an account on the site).
 *
 *   /api/download?file=<name>   a file from private-downloads/
 *   /api/download?id=<uuid>     a tool_resources row (founder-managed)
 *   &l=ar|en&next=<path>        where to send a visitor who must log in
 *
 * The files no longer live in public/, so the old /downloads/... links
 * stop working and the only way to a file is through this check.
 */
const DIR = path.join(process.cwd(), "private-downloads");

const TYPES: Record<string, string> = {
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".zip": "application/zip",
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function safeNext(value: string | null, locale: string): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : `/${locale}/free-tools`;
}

async function serveLocal(name: string) {
  const files = await readdir(DIR);
  if (!files.includes(name)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = await readFile(path.join(DIR, name));
  return new NextResponse(body, {
    headers: {
      "Content-Type": TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const locale = url.searchParams.get("l") === "en" ? "en" : "ar";
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = safeNext(url.searchParams.get("next"), locale);
    return NextResponse.redirect(new URL(`/${locale}/login?next=${encodeURIComponent(next)}`, url.origin));
  }

  const file = url.searchParams.get("file");
  if (file) return serveLocal(path.basename(file));

  const id = url.searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { data } = await supabase.from("tool_resources").select("file_url, file_name").eq("id", id).maybeSingle();
  const fileUrl = (data?.file_url as string | null) ?? null;
  if (!fileUrl) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (fileUrl.startsWith("/downloads/")) return serveLocal(path.basename(fileUrl));

  // Founder uploads live in Supabase Storage: fetch on the server so
  // the storage address is never shown on the page.
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\//i.test(fileUrl)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const upstream = await fetch(fileUrl);
  if (!upstream.ok || !upstream.body) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  const name = (data?.file_name as string | null) ?? path.basename(new URL(fileUrl).pathname);
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
