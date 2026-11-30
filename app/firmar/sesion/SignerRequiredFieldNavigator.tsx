"use client";

import { useState } from "react";
import { signerRequiredProgress } from "@/lib/signatures/signer/required-fields";

type NavigableField = Readonly<{
  id: string;
  label: string;
  field_type: string;
  page_index: number;
  required: boolean;
  completed: boolean;
}>;

export default function SignerRequiredFieldNavigator({
  fields,
}: {
  fields: readonly NavigableField[];
}) {
  const { pending, completed, total } = signerRequiredProgress(fields);
  const [cursor, setCursor] = useState(0);
  const progress = total ? Math.round((completed / total) * 100) : 100;

  function nextRequiredField() {
    if (!pending.length) return;
    const field = pending[cursor % pending.length];
    setCursor((value) => value + 1);
    window.dispatchEvent(
      new CustomEvent("boriki:signer-page", {
        detail: { pageIndex: field.page_index, fieldId: field.id },
      }),
    );
    document.querySelector("[data-required-focus]")?.removeAttribute("data-required-focus");
    const container = document.getElementById(`signer-field-${field.id}`);
    container?.setAttribute("data-required-focus", "");
    container?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "center",
    });
    const control = container?.querySelector<HTMLElement>(
      "input:not([type=hidden]):not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    );
    (control ?? container)?.focus({ preventScroll: true });
  }

  return (
    <nav
      className="signer-required-navigator"
      aria-label="Progreso de campos requeridos"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">
            {completed} de {total} campos requeridos completados
          </p>
          <span className="text-xs text-slate-500">
            {progress}%
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-[#11518b] transition-all"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      </div>
      <button
        className="min-h-11 rounded-lg bg-[#0d1b2a] px-4 py-2 text-sm font-semibold text-white disabled:bg-emerald-700"
        disabled={!pending.length}
        onClick={nextRequiredField}
        type="button"
      >
        {pending.length ? "Próximo campo" : "Listo para finalizar"}
      </button>
    </nav>
  );
}
