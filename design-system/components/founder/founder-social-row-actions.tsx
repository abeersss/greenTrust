"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { toggleSocialPost, deleteSocialPost } from "@/lib/actions/founder-social";
import type { AppLocale } from "@/lib/i18n/config";

/** Hide/show or delete one social post from the Founder list. */
export function FounderSocialRowActions({
  locale,
  postId,
  isActive,
}: {
  locale: AppLocale;
  postId: string;
  isActive: boolean;
}) {
  const [pending, setPending] = React.useState(false);

  async function handleToggle() {
    setPending(true);
    await toggleSocialPost(locale, postId, !isActive);
    setPending(false);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setPending(true);
    await deleteSocialPost(locale, postId);
    setPending(false);
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={handleToggle} disabled={pending}>
        {isActive ? "Hide" : "Show"}
      </Button>
      <Button variant="destructive" size="sm" onClick={handleDelete} disabled={pending}>
        Delete
      </Button>
    </div>
  );
}
