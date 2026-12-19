import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, CardHeader, CardDescription, CardContent } from "@/components/ui/card";
import { UnsubscribeForm } from "@/components/forms/unsubscribe-form";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";

const copy = {
  en: {
    title: "Unsubscribe from CyberAbeer emails",
    subtitle: "Confirm below and we'll stop sending you CyberAbeer newsletters. Account and security emails are not affected.",
  },
  ar: {
    title: "إلغاء الاشتراك في رسائل CyberAbeer",
    subtitle: "أكّد أدناه وسنتوقف عن إرسال نشرات CyberAbeer إليك. لا يؤثر ذلك على رسائل الحساب والأمان.",
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const t = copy[locale as AppLocale];
  return buildMetadata({ locale, path: "unsubscribe", title: t.title, description: t.subtitle, noIndex: true });
}

/**
 * Newsletter unsubscribe landing page (John, 2026-12-06). Linked from
 * every campaign footer with a signed contact id. Loading the page
 * changes nothing (email security scanners open links automatically);
 * the reader has to press the button.
 */
export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;
  const t = copy[l];
  const sp = await searchParams;
  const contactId = typeof sp.c === "string" ? sp.c : "";
  const token = typeof sp.t === "string" ? sp.t : "";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center px-4 py-12 tablet:px-6">
      <Card className="w-full">
        <CardHeader>
          <h1 className="font-display text-xl font-bold text-text-primary">{t.title}</h1>
          <CardDescription>{t.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <UnsubscribeForm locale={l} contactId={contactId} token={token} />
        </CardContent>
      </Card>
    </div>
  );
}
