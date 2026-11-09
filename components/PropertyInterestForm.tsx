"use client";

import { useState } from "react";

type Props = {
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
  municipality: string;
  professionalName: string;
};

export default function PropertyInterestForm({
  propertyId,
  propertySlug,
  propertyTitle,
  municipality,
  professionalName,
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
      if (!response.ok) throw new Error(result.error || "No se pudo enviar el mensaje. Inténtalo nuevamente.");
      form.reset();
      setStatus({ type: "success", message: "¡Gracias! Tu mensaje fue enviado. Ivonne se comunicará contigo pronto." });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "No se pudo enviar el mensaje. Inténtalo nuevamente." });
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-[#d8dee7] bg-white px-3.5 py-2.5 text-base text-[#172b42] shadow-sm outline-none transition placeholder:text-[#8995a3] focus:border-[#11518b] focus:ring-2 focus:ring-[#11518b]/15";
  return (
    <section aria-labelledby="property-interest-title" className="mt-5">
      <h2 id="property-interest-title" className="text-xl font-bold text-[#11518b]">¡Me interesa esta propiedad!</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#4d4d4d]">
        Solicita más información sobre {propertyTitle} en {municipality}. ¡{professionalName} está aquí para ayudarte!
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3.5" data-clarity-mask="true">
        <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="property-interest-website">Sitio web</label>
          <input id="property-interest-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="property-interest-name" className="text-sm font-semibold text-[#172b42]">Nombre completo <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-name" name="name" autoComplete="name" maxLength={120} required />
        </div>
        <div>
          <label htmlFor="property-interest-email" className="text-sm font-semibold text-[#172b42]">Correo electrónico <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-email" name="email" type="email" autoComplete="email" maxLength={254} required />
        </div>
        <div>
          <label htmlFor="property-interest-phone" className="text-sm font-semibold text-[#172b42]">Teléfono <span aria-hidden="true" className="text-red-600">*</span></label>
          <input className={inputClass} id="property-interest-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} required />
        </div>
        <div>
          <label htmlFor="property-interest-message" className="text-sm font-semibold text-[#172b42]">Mensaje <span className="font-normal text-[#687789]">(opcional)</span></label>
          <textarea className={`${inputClass} resize-y`} id="property-interest-message" name="message" rows={3} maxLength={2000} />
        </div>
        {status && <p role={status.type === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-xl border p-3 text-sm ${status.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{status.message}</p>}
        <button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#11518b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0d406d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#11518b] disabled:cursor-wait disabled:opacity-60">
          {loading ? "Enviando…" : "Enviar mensaje"}
        </button>
      </form>
    </section>
  );
}
