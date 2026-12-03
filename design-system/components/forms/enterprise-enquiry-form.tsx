"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { submitEnterpriseEnquiry } from "@/lib/actions/enterprise-enquiry";
import { trackEvent } from "@/lib/analytics/track";
import type { AppLocale } from "@/lib/i18n/config";

const companySizes = ["1-50", "51-250", "251-1000", "1000+"] as const;

export interface EnquiryInterestOption {
  value: string;
  label: string;
  description?: string;
}

export interface EnterpriseEnquiryFormProps {
  locale: AppLocale;
  /** Prefix for element ids, so two forms can share a page. */
  idPrefix?: string;
  /** Radio choices recorded as the enquiry's `use_case` (e.g. Aegis demo vs pilot). */
  interestOptions?: EnquiryInterestOption[];
  interestLegend?: string;
  defaultInterest?: string;
  /** Analytics context, e.g. "aegis". Sent with the started/submitted events. */
  source?: string;
  submitLabel?: string;
  successTitle?: string;
  successBody?: string;
  messageLabel?: string;
  messageHint?: string;
}

export function EnterpriseEnquiryForm({
  locale,
  idPrefix = "ee",
  interestOptions,
  interestLegend,
  defaultInterest,
  source,
  submitLabel,
  successTitle,
  successBody,
  messageLabel,
  messageHint,
}: EnterpriseEnquiryFormProps) {
  const t = useTranslations("contact");
  const tCommon = useTranslations("common");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [companySize, setCompanySize] = React.useState<string>("");
  const [interest, setInterest] = React.useState<string>(defaultInterest ?? interestOptions?.[0]?.value ?? "");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const startedRef = React.useRef(false);
  const successRef = React.useRef<HTMLDivElement>(null);
  const isAr = locale === "ar";
  const fieldError = (key: string) =>
    fieldErrors[key]?.length
      ? key === "email"
        ? isAr
          ? "أدخل بريدًا إلكترونيًا صحيحًا."
          : "Enter a valid email address."
        : isAr
          ? "هذا الحقل مطلوب."
          : "This field is required."
      : undefined;

  function handleFocus() {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent("enterprise_contact_started", source ? { locale, source } : { locale });
  }

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    setErrorMessage(null);
    setFieldErrors({});

    const result = await submitEnterpriseEnquiry({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      organization: String(formData.get("organization") ?? ""),
      companySize: (companySize || undefined) as (typeof companySizes)[number] | undefined,
      interest: interestOptions ? interest : String(formData.get("interest") ?? ""),
      message: String(formData.get("message") ?? ""),
      locale,
      website: String(formData.get("website") ?? ""),
    });

    if (result.status === "success") {
      setStatus("success");
      trackEvent(
        "enterprise_enquiry_submitted",
        source ? { locale, source, interest: interestOptions ? interest : "" } : { locale }
      );
    } else {
      setStatus("error");
      setFieldErrors(result.fieldErrors ?? {});
      setErrorMessage(
        result.fieldErrors && Object.keys(result.fieldErrors).length
          ? isAr
            ? "يرجى تصحيح الحقول المحددة أدناه."
            : "Check the highlighted fields and try again."
          : result.message
      );
    }
  }

  React.useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  if (status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-md border border-success-600/30 bg-success-600/5 p-4 outline-none"
      >
        <p className="font-semibold text-success-600">{successTitle ?? t("enterpriseSuccess")}</p>
        {successBody && <p className="mt-1 text-sm text-text-secondary">{successBody}</p>}
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="space-y-4" onFocus={handleFocus}>
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute h-0 w-0 opacity-0 [inset-inline-start:-9999px]"
      />

      <FormField id={`${idPrefix}-name`} label={t("fields.name")} required error={fieldError("name")}>
        <Input name="name" required autoComplete="name" />
      </FormField>

      <FormField id={`${idPrefix}-email`} label={t("fields.email")} required error={fieldError("email")}>
        <Input type="email" name="email" required autoComplete="email" />
      </FormField>

      <FormField id={`${idPrefix}-organization`} label={t("fields.organization")} required error={fieldError("organization")}>
        <Input name="organization" required autoComplete="organization" />
      </FormField>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-company-size`}>{t("fields.companySize")}</Label>
        <Select value={companySize} onValueChange={setCompanySize}>
          <SelectTrigger id={`${idPrefix}-company-size`}>
            <SelectValue placeholder="-" />
          </SelectTrigger>
          <SelectContent>
            {companySizes.map((size) => (
              <SelectItem key={size} value={size}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {interestOptions && interestOptions.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-text-primary">{interestLegend}</legend>
          {interestOptions.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 focus-within:ring-2 focus-within:ring-primary has-[:checked]:border-primary"
            >
              <input
                type="radio"
                name="interest"
                value={opt.value}
                checked={interest === opt.value}
                onChange={() => setInterest(opt.value)}
                className="mt-1 h-4 w-4 accent-[var(--color-primary,currentColor)]"
              />
              <span>
                <span className="block text-sm font-medium text-text-primary">{opt.label}</span>
                {opt.description && <span className="block text-xs text-text-secondary">{opt.description}</span>}
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <FormField
        id={`${idPrefix}-message`}
        label={messageLabel ?? t("fields.message")}
        hint={messageHint}
        required
        error={fieldError("message")}
      >
        <Textarea name="message" required rows={4} maxLength={4000} />
      </FormField>

      <Button type="submit" loading={status === "loading"} className="w-full">
        {submitLabel ?? tCommon("submit")}
      </Button>
      <p aria-live="polite" className="text-sm text-danger-600">
        {status === "error" ? errorMessage : ""}
      </p>
    </form>
  );
}
