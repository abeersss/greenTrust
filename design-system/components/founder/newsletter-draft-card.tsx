"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  sendDraftCampaign,
  sendDraftTest,
  deleteDraftCampaign,
  previewDraftHtml,
} from "@/lib/actions/founder-newsletter";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * One agent-prepared newsletter draft awaiting the founder's approval
 * (John, 2026-12-06). Preview renders the exact email (sanitized body +
 * branded wrapper) inside a fully sandboxed iframe -- no scripts, no
 * same-origin access. Send is two-step with the live recipient count,
 * the same pattern as the compose form.
 */
export function NewsletterDraftCard({
  locale,
  id,
  subject,
  segmentLabel,
  recipientCount,
  createdAt,
}: {
  locale: AppLocale;
  id: string;
  subject: string;
  segmentLabel: string;
  recipientCount: number;
  createdAt: string;
}) {
  const [html, setHtml] = React.useState<string | null>(null);
  const [confirming, setConfirming] = React.useState(false);
  const [pending, setPending] = React.useState<null | "preview" | "test" | "send" | "delete">(null);
  const [message, setMessage] = React.useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function togglePreview() {
    if (html) {
      setHtml(null);
      return;
    }
    setPending("preview");
    const result = await previewDraftHtml(locale, id);
    setPending(null);
    if (result.status === "success" && result.data) setHtml(result.data.html);
    else if (result.status === "error") setMessage({ tone: "error", text: result.message });
  }

  async function handleTest() {
    setPending("test");
    setMessage(null);
    const result = await sendDraftTest(locale, id);
    setPending(null);
    if (result.status === "success" && result.data) {
      setMessage({ tone: "ok", text: `Test copy sent to ${result.data.to}. The draft is unchanged.` });
    } else if (result.status === "error") {
      setMessage({ tone: "error", text: result.message });
    }
  }

  async function handleSend() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setPending("send");
    setMessage(null);
    const result = await sendDraftCampaign(locale, id);
    setPending(null);
    setConfirming(false);
    if (result.status === "success" && result.data) {
      const d = result.data;
      setMessage({
        tone: d.notConfigured ? "error" : "ok",
        text: d.notConfigured
          ? "Logged, but no emails went out: RESEND_API_KEY isn't set."
          : `Sent to ${d.sentCount} of ${d.recipientCount} subscriber(s).`,
      });
    } else if (result.status === "error") {
      setMessage({ tone: "error", text: result.message });
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this draft? This cannot be undone.")) return;
    setPending("delete");
    const result = await deleteDraftCampaign(locale, id);
    setPending(null);
    if (result.status === "error") setMessage({ tone: "error", text: result.message });
  }

  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-medium text-text-primary">{subject}</p>
          <p className="mt-1 text-xs text-text-muted">
            {segmentLabel} · {recipientCount} active subscriber{recipientCount === 1 ? "" : "s"} · prepared{" "}
            {new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <Badge variant="neutral">draft</Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={togglePreview} loading={pending === "preview"}>
          {html ? "Hide preview" : "Preview email"}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={handleTest} loading={pending === "test"} disabled={pending !== null && pending !== "test"}>
          Send test to me
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={handleDelete}
          loading={pending === "delete"}
          disabled={pending !== null && pending !== "delete"}
        >
          Delete draft
        </Button>
      </div>

      {html && (
        <iframe
          title={`Preview: ${subject}`}
          sandbox=""
          srcDoc={html}
          className="mt-3 h-[520px] w-full rounded-control border border-border bg-white"
        />
      )}

      {message && (
        <p className={`mt-3 text-sm ${message.tone === "error" ? "text-danger-600" : "text-text-secondary"}`}>{message.text}</p>
      )}

      <div className="mt-3">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface-raised p-3">
            <p className="text-sm text-text-primary">
              Send to <strong>{recipientCount}</strong> subscriber{recipientCount === 1 ? "" : "s"}? This can&apos;t be undone.
            </p>
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={handleSend} loading={pending === "send"}>
                Confirm &amp; send
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(false)} disabled={pending === "send"}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" onClick={handleSend} disabled={recipientCount === 0 || pending !== null}>
            {recipientCount === 0 ? "Approve & send (no subscribers in this segment)" : "Approve & send"}
          </Button>
        )}
      </div>
    </div>
  );
}
