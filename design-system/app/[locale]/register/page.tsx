import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { RegisterForm } from "@/components/forms/register-form";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { safeReturnPath } from "@/lib/auth/return-path";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildMetadata({
    locale,
    path: "register",
    title: t("registerTitle"),
    description: t("registerTitle"),
    noIndex: true,
  });
}

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { locale } = await params;
  const rawNext = (await searchParams).next;
  // Same-site return path from the lab login gate (task 37); anything
  // else is dropped. Registration itself is unchanged.
  const next = safeReturnPath(Array.isArray(rawNext) ? rawNext[0] : rawNext);
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  const t = await getTranslations({ locale, namespace: "auth.register" });

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center px-4 py-12 tablet:px-6">
      {/* Visually hidden h1: keeps the heading hierarchy starting at h1
          for screen reader and outline navigation, while the visible
          Card title (an h3, by design) stays the on-screen heading. */}
      <h1 className="sr-only">{t("title")}</h1>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm locale={l} next={next} />
        </CardContent>
      </Card>
    </div>
  );
}
