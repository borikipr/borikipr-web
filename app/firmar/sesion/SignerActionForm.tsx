"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";

export default function SignerActionForm({
  action,
  destination,
  className,
  errorMessage,
  children,
  blocked = false,
}: {
  action: string;
  destination: string;
  className?: string;
  errorMessage: string;
  children: ReactNode;
  blocked?: boolean;
}) {
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(event.currentTarget.action, {
        method: "POST",
        body: new FormData(event.currentTarget),
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (response.status === 422 && action === "/api/signatures/session/field") {
        setError("El valor no cabe en este campo. Usa un valor más corto si es correcto o pide al remitente que amplíe el campo.");
        setSubmitting(false);
        inFlight.current = false;
        return;
      }
      if (response.status === 409 && action === "/api/signatures/session/complete") {
        setError("Completa los campos requeridos para finalizar.");
        setSubmitting(false);
        inFlight.current = false;
        return;
      }
      if (response.status !== 204) throw new Error("signer_mutation_rejected");
      window.location.assign(destination);
    } catch {
      setError(errorMessage);
      setSubmitting(false);
      inFlight.current = false;
    }
  }

  return (
    <form action={action} method="post" className={className} onSubmit={submit} aria-busy={submitting}>
      <fieldset disabled={submitting || blocked} className="contents">
        {children}
      </fieldset>
      {submitting ? <p role="status" className="text-sm">Procesando…</p> : null}
      {error ? <p role="alert" className="mt-3 text-sm leading-6 text-red-700">{error}</p> : null}
    </form>
  );
}
