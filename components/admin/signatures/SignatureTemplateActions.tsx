"use client";
import design from "@/components/admin/AdminDesign.module.css";

import { useActionState } from "react";
import {
  archiveSignatureTemplateAction,
  deleteSignatureTemplateAction,
  duplicateSignatureTemplateAction,
  editSignatureTemplateAction,
  type SignatureAdminActionState,
} from "@/app/admin/signatures/actions";

const INITIAL: SignatureAdminActionState = { ok:false, message:"" };

function Result({state}:{state:SignatureAdminActionState}) {
  return state.message ? <p className={`mt-2 text-sm ${state.ok?"text-emerald-700":"text-red-700"}`} aria-live="polite">{state.message}</p> : null;
}

export default function SignatureTemplateActions({templateId,name,description,status,canManage}:{
  templateId:string;name:string;description:string|null;status:"active"|"archived";canManage:boolean;
}) {
  const [editState,edit,editPending]=useActionState(editSignatureTemplateAction,INITIAL);
  const [duplicateState,duplicate,duplicatePending]=useActionState(duplicateSignatureTemplateAction,INITIAL);
  const [archiveState,archive,archivePending]=useActionState(archiveSignatureTemplateAction,INITIAL);
  const [deleteState,remove,deletePending]=useActionState(deleteSignatureTemplateAction,INITIAL);
  if(!canManage)return null;
  return <details className="mt-4 rounded-xl border border-slate-200 p-3 text-sm">
    <summary className="cursor-pointer font-semibold text-[#11518b]">Administrar plantilla</summary>
    {status==="active"&&<form action={edit} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3">
      <input type="hidden" name="templateId" value={templateId}/>
      <label className="grid gap-1 font-medium">Renombrar o editar descripción<input className={design.control} name="name" defaultValue={name} required maxLength={200}/></label>
      <textarea className={`${design.control} min-h-16`} name="description" defaultValue={description??""} aria-label="Descripción" maxLength={500}/>
      <button data-variant="outline" className={`${design.button} justify-self-start`} disabled={editPending}>Guardar cambios</button><Result state={editState}/>
    </form>}
    {status==="active"&&<form action={duplicate} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3">
      <input type="hidden" name="templateId" value={templateId}/>
      <label className="grid gap-1 font-medium">Nombre de la copia<input className={design.control} name="name" defaultValue={`Copia de ${name}`} required maxLength={200}/></label>
      <button data-variant="outline" className={`${design.button} justify-self-start`} disabled={duplicatePending}>Duplicar plantilla</button><Result state={duplicateState}/>
    </form>}
    {status==="active"&&<form action={archive} className="mt-3 grid gap-2">
      <input type="hidden" name="templateId" value={templateId}/>
      <button data-variant="outline" className={`${design.button} justify-self-start`} disabled={archivePending}>Archivar plantilla</button><Result state={archiveState}/>
    </form>}
    <form action={remove} className="mt-3 grid gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
      <input type="hidden" name="templateId" value={templateId}/>
      <p>Eliminar la plantilla no elimina su PDF ni las solicitudes existentes. La acción no se puede deshacer.</p>
      <label className="flex items-start gap-2"><input className="mt-1" type="checkbox" name="deleteAcknowledged" value="true" required/><span>Confirmo eliminar “{name}”.</span></label>
      <button data-variant="danger" className={`${design.button} justify-self-start`} disabled={deletePending}>Eliminar plantilla</button><Result state={deleteState}/>
    </form>
  </details>;
}
