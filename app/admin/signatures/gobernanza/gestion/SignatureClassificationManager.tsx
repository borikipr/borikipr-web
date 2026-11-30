"use client";

import { useActionState } from "react";
import { approveClassificationAction, createClassificationAction, submitClassificationAction, type GovernanceActionState } from "../actions";

type ClassificationRow = Readonly<{
  id: string; document_type: string; document_scope: string | null; status: string; version_number: number;
  display_name: string | null; description: string | null; permitted_signing_use: string | null;
  approval_mode: string | null; approval_reference: string | null; created_at: string;
}>;
const INITIAL: GovernanceActionState = { ok: false, message: "" };

function Feedback({state}:{state:GovernanceActionState}) { return state.message ? <p className={`text-sm ${state.ok ? "text-emerald-800" : "text-red-800"}`} role={state.ok ? "status" : "alert"}>{state.message}</p> : null; }

export function SignatureClassificationManager({rows}:{rows:readonly ClassificationRow[]}) {
  const [createState,createAction,creating]=useActionState(createClassificationAction,INITIAL);
  return <div className="grid gap-5">
    <section className="surface-card p-5">
      <h2 className="text-lg font-semibold">Añadir tipo personalizado</h2>
      <p className="mt-1 text-sm text-slate-600">El alcance determina si requiere aprobación interna o revisión externa. Esta clasificación queda en el historial de gobernanza.</p>
      <form action={createAction} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Tipo de documento<input className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" name="documentType" minLength={2} maxLength={120} required /></label>
        <label className="text-sm font-semibold">Nombre visible<input className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" name="displayName" maxLength={200} required /></label>
        <label className="text-sm font-semibold">Alcance<select className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" name="documentScope" defaultValue="formality_caution"><option value="ordinary_brokerage">Corretaje ordinario</option><option value="formality_caution">Formalidad por confirmar</option><option value="externally_controlled">Control externo</option></select></label>
        <label className="text-sm font-semibold">Descripción<textarea className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" name="description" maxLength={2000} required /></label>
        <label className="text-sm font-semibold sm:col-span-2">Uso permitido para firma<textarea className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" name="permittedSigningUse" maxLength={2000} required /></label>
        <button className="btn-primary justify-self-start" disabled={creating}>Crear borrador</button><Feedback state={createState}/>
      </form>
    </section>
    <section className="grid gap-3" aria-label="Clasificaciones de documentos">
      {rows.length ? rows.map((row)=><ClassificationCard key={row.id} row={row}/>) : <div className="surface-card p-5 text-sm text-slate-600">No hay clasificaciones registradas.</div>}
    </section>
  </div>;
}

function ClassificationCard({row}:{row:ClassificationRow}) {
  const [submitState,submitAction,submitting]=useActionState(submitClassificationAction,INITIAL);
  const [approveState,approveAction,approving]=useActionState(approveClassificationAction,INITIAL);
  return <article className="surface-card grid gap-3 p-5">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{row.display_name ?? row.document_type}</h2><p className="text-sm text-slate-600">{row.document_type} · {row.document_scope ?? "Alcance histórico pendiente"} · versión {row.version_number}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{row.status}</span></div>
    {row.description && <p className="text-sm text-slate-700">{row.description}</p>}
    {row.status === "draft" && <form action={submitAction} className="grid gap-2"><input name="id" type="hidden" value={row.id}/><button className="btn-secondary justify-self-start" disabled={submitting}>Enviar a revisión</button><Feedback state={submitState}/></form>}
    {row.status === "pending" && <form action={approveAction} className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
      <input name="id" type="hidden" value={row.id}/>
      <label className="text-sm font-semibold">Decisión<select name="approvalMode" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"><option value="internal_business">Aprobación interna</option><option value="external_review">Revisión externa</option><option value="out_of_scope">Fuera de alcance · no enviar</option></select></label>
      <label className="text-sm font-semibold">Rol del aprobador<input name="approverRole" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" maxLength={200} required/></label>
      <label className="text-sm font-semibold">Referencia de aprobación<input name="approvalReference" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" maxLength={200} required/></label>
      <label className="text-sm font-semibold">Fecha de aprobación<input name="approvalDate" type="date" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" required/></label>
      <label className="text-sm font-semibold">Vigente desde<input name="effectiveFrom" type="datetime-local" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" required/></label>
      <label className="text-sm font-semibold">Nombre revisor externo (si aplica)<input name="externalReviewerName" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" maxLength={200}/></label>
      <label className="text-sm font-semibold">Referencia revisión externa (si aplica)<input name="externalReviewerReference" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" maxLength={500}/></label>
      <label className="flex items-start gap-2 text-sm sm:col-span-2"><input className="mt-1" name="immutableAcknowledged" type="checkbox" value="true" required/><span>Confirmo que revisé el alcance y que la decisión y su evidencia son correctas. El registro aprobado será inmutable.</span></label>
      <button className="btn-primary justify-self-start" disabled={approving}>Registrar decisión</button><Feedback state={approveState}/>
    </form>}
    {row.status === "approved" && <p className="text-sm text-slate-600">Aprobación: {row.approval_mode} · referencia {row.approval_reference ?? "registrada"}</p>}
  </article>;
}
