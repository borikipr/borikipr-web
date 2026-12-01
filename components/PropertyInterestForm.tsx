"use client";

import { useState } from "react";
import type { DictionaryShape } from "@/lib/i18n/get-dictionary";

type Copy = DictionaryShape["propertyDetail"]["interestForm"];

type Props = {
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
  municipality: string;
  professionalName: string;
  copy: Copy;
};

export default function PropertyInterestForm({
  propertyId,
  propertySlug,
  propertyTitle,
  municipality,
  professionalName,
  copy,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus(null);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/property-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"), email: values.get("email"), phone: values.get("phone"),
          message: values.get("message"), website: values.get("website"), propertyId, propertySlug,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        const serverMessage = typeof result.error === "string" ? result.error : "";
        const localizedMessage = serverMessage.includes("varias solicitudes")
          ? copy.rateLimited
          : serverMessage.startsWith("Verifica tu nombre")
            ? copy.invalidFields
            : serverMessage.startsWith("No pudimos identificar esta propiedad")
              ? copy.propertyNotFound
              : copy.sendError;
        throw new Error(localizedMessage);
      }
      form.reset();
      setStatus({ type: "success", message: copy.success.replaceAll("{professional}", professionalName) });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const knownMessages = [copy.rateLimited, copy.invalidFields, copy.propertyNotFound, copy.sendError];
      setStatus({ type: "error", message: knownMessages.includes(message) ? message : copy.sendError });
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-[#d8dee7] bg-white px-3.5 py-2.5 text-base text-[#172b42] shadow-sm outline-none transition placeholder:text-[#8995a3] focus:border-[#11518b] focus:ring-2 focus:ring-[#11518b]/15";
  const setFieldValidity = (event: React.InvalidEvent<HTMLInputElement>) => {
    event.currentTarget.setCustomValidity(
      event.currentTarget.validity.typeMismatch ? copy.invalidEmail : copy.requiredField
    );
  };
  const clearFieldValidity = (event: React.FormEvent<HTMLInputElement>) => {
    event.currentTarget.setCustomValidity("");
  };
  return (
    <section aria-labelledby="property-interest-title" className="mt-5">
      <h2 id="property-interest-title" className="text-xl font-bold text-[#11518b]">{copy.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#4d4d4d]">
        {copy.introduction
          .replaceAll("{property}", propertyTitle)
          .replaceAll("{municipality}", municipality)
          .replaceAll("{professional}", professionalName)}
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3.5" data-clarity-mask="true">
        <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="property-interest-website">{copy.websiteLabel}</label>
          <input id="property-interest-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="property-interest-name" className="text-sm font-semibold text-[#172b42]">{copy.fullName} <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-name" name="name" autoComplete="name" maxLength={120} required onInvalid={setFieldValidity} onInput={clearFieldValidity} />
        </div>
        <div>
          <label htmlFor="property-interest-email" className="text-sm font-semibold text-[#172b42]">{copy.email} <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-email" name="email" type="email" autoComplete="email" maxLength={254} required onInvalid={setFieldValidity} onInput={clearFieldValidity} />
        </div>
        <div>
          <label htmlFor="property-interest-phone" className="text-sm font-semibold text-[#172b42]">{copy.phone} <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} required onInvalid={setFieldValidity} onInput={clearFieldValidity} />
        </div>
        <div>
          <label htmlFor="property-interest-message" className="text-sm font-semibold text-[#172b42]">{copy.message} <span className="font-normal text-[#687789]">{copy.optional}</span></label>
          <textarea className={`${inputClass} resize-y`} id="property-interest-message" name="message" rows={3} maxLength={2000} />
        </div>
        {status && <p role={status.type === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-xl border p-3 text-sm ${status.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{status.message}</p>}
        <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#11518b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0d406d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#11518b] disabled:cursor-wait disabled:opacity-60">
          {loading ? copy.sending : copy.send}
        </button>
      </form>
    </section>
  );
}
