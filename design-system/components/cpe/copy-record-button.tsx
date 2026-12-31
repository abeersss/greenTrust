"use client";
import * as React from "react";
import { Copy, Check } from "lucide-react";

/** Copies the learner's CPE record as plain text (for the ISC2 / ISACA CPE forms). */
export function CopyRecordButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = React.useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 2500);
        } catch {
          setOk(false);
        }
      }}
      className="inline-flex h-10 items-center gap-2 rounded-control border border-border-strong px-4 text-sm font-medium text-text-primary hover:bg-surface-tint"
    >
      {ok ? <Check className="h-4 w-4 text-success-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite">{ok ? done : label}</span>
    </button>
  );
}
