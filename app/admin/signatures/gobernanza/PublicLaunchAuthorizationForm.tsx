"use client";
import design from "@/components/admin/AdminDesign.module.css";

import { useActionState } from "react";
import { authorizePublicLaunchAction, type GovernanceActionState } from "./actions";

const initialState: GovernanceActionState = { ok: false, message: "" };
const confirmationPhrase = "AUTORIZAR LANZAMIENTO PUBLICO";

export function PublicLaunchAuthorizationForm() {
  const [state, action, pending] = useActionState(authorizePublicLaunchAction, initialState);

  return <form action={action} className="grid gap-4 border-t border-slate-200 p-5">
    <div>
      <h3 className="font-semibold text-slate-950">Renovar autorización de firma pública</h3>
      <p className="mt-1 text-sm text-slate-600">Solo registra una nueva autorización si la preparación de producción está aprobada. La bandera debe estar apagada durante este paso.</p>
    </div>
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input className="mt-1" name="explicitConfirmation" type="checkbox" value="true" required />
      <span>Confirmo que revisé la preparación vigente y autorizo el lanzamiento público de firmas elegibles. La decisión y su evidencia quedarán registradas en el historial inmutable.</span>
    </label>
    <label className="grid gap-1 text-sm font-semibold text-slate-800">
      Escribe <span className="font-mono">{confirmationPhrase}</span>
      <input className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" name="confirmationPhrase" autoComplete="off" required />
    </label>
    <label className="grid gap-1 text-sm font-semibold text-slate-800">
      Nota de autorización <span className="font-normal text-slate-600">(opcional)</span>
      <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" name="notes" maxLength={1000} rows={3} />
    </label>
    <button data-variant="primary" className={`${design.button} justify-self-start`} disabled={pending}>
      {pending ? "Verificando preparación…" : "Registrar y renovar autorización"}
    </button>
    {state.message && <p className={`text-sm ${state.ok ? "text-emerald-800" : "text-red-800"}`} role={state.ok ? "status" : "alert"}>{state.message}</p>}
    {state.readinessHash && <div className="grid gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
      <p className="text-sm font-semibold text-emerald-950">Autorización registrada. Se conserva en Borikí y la firma se habilita cuando el servicio está activo y cumple los controles de preparación.</p>
      <code className="break-all rounded bg-white p-3 text-xs text-slate-900">{state.readinessHash}</code>
      <p className="text-sm text-emerald-900">Después activa <code>SIGNING_PUBLIC_ENABLED=true</code> en Production y despliega esos cambios de entorno. La firma seguirá cerrada hasta que la autorización, el hash y la bandera coincidan.</p>
    </div>}
  </form>;
}
