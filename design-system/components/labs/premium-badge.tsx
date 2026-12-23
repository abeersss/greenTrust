import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/lib/i18n/config";

const LABEL = { en: "Premium", ar: "مميز" } as const;

/** Small "Premium" pill for lab cards and the account page (backlog task 27). */
export function PremiumBadge({ locale, className }: { locale: AppLocale; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold text-warning-600",
        className
      )}
    >
      <Crown className="h-3 w-3" aria-hidden />
      {LABEL[locale]}
    </span>
  );
}
