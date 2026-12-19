"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { confirmUnsubscribe } from "@/lib/actions/newsletter-unsubscribe";
import type { AppLocale } from "@/lib/i18n/config";

const copy = {
  en: {
    confirm: "Unsubscribe me",
    working: "Unsubscribing...",
    done: "You're unsubscribed. You won't receive CyberAbeer newsletters any more.",
    resubscribe: "Changed your mind? You can subscribe again at any time from the site footer.",
    invalid: "This unsubscribe link is invalid or incomplete. Please use the link from your most recent email, or write to info@cyberabeer.com and we'll remove you.",
    error: "Something went wrong. Please try again in a minute, or write to info@cyberabeer.com and we'll remove you.",
    home: "Back to CyberAbeer",
  },
  ar: {
    confirm: "إلغاء اشتراكي",
    working: "جارٍ إلغاء الاشتراك...",
    done: "تم إلغاء اشتراكك. لن تصلك نشرات CyberAbeer بعد الآن.",
    resubscribe: "غيّرت رأيك؟ يمكنك الاشتراك مجددًا في أي وقت من أسفل الموقع.",
    invalid: "رابط إلغاء الاشتراك غير صالح أو غير مكتمل. يُرجى استخدام الرابط في أحدث رسالة وصلتك، أو راسلنا على info@cyberabeer.com وسنزيلك من القائمة.",
    error: "حدث خطأ ما. يُرجى المحاولة بعد دقيقة، أو راسلنا على info@cyberabeer.com وسنزيلك من القائمة.",
    home: "العودة إلى CyberAbeer",
  },
} as const;

export function UnsubscribeForm({
  locale,
  contactId,
  token,
}: {
  locale: AppLocale;
  contactId: string;
  token: string;
}) {
  const t = copy[locale];
  const [state, setState] = React.useState<"idle" | "loading" | "unsubscribed" | "invalid" | "error">(
    contactId && token ? "idle" : "invalid"
  );

  async function handleConfirm() {
    setState("loading");
    const outcome = await confirmUnsubscribe(contactId, token);
    setState(outcome);
  }

  if (state === "unsubscribed") {
    return (
      <div className="flex flex-col gap-3" role="status">
        <p className="text-sm font-medium text-text-primary">{t.done}</p>
        <p className="text-sm text-text-muted">{t.resubscribe}</p>
        <Link href={`/${locale}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          {t.home}
        </Link>
      </div>
    );
  }

  if (state === "invalid" || state === "error") {
    return (
      <div className="flex flex-col gap-3" role="alert">
        <p className="text-sm text-danger-600">{state === "invalid" ? t.invalid : t.error}</p>
        {state === "error" && (
          <Button type="button" variant="outline" className="self-start" onClick={() => setState("idle")}>
            {t.confirm}
          </Button>
        )}
      </div>
    );
  }

  return (
    <Button type="button" className="self-start" onClick={handleConfirm} loading={state === "loading"}>
      {state === "loading" ? t.working : t.confirm}
    </Button>
  );
}
