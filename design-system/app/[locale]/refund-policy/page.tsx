import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal/legal-page";
import { buildMetadata } from "@/lib/seo/metadata";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { LEGAL_DOCS } from "@/lib/legal/content";

const doc = LEGAL_DOCS["refund-policy"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return buildMetadata({
    locale,
    path: "refund-policy",
    title: `${doc.title[locale]} | CyberAbeer`,
    description: doc.intro[locale].slice(0, 155),
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  return <LegalPage doc={doc} locale={locale as AppLocale} />;
}
