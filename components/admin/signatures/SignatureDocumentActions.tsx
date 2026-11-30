"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { Archive, Ban, Copy, Download, Eye, FilePenLine, History, RotateCcw, Settings2, Trash2 } from "lucide-react";
import {
  archiveSignatureDraftAction, correctSignatureRequestAction, deleteSignatureDraftAction,
  duplicateSignatureRequestAction, restoreSignatureRequestAction, saveSignatureTemplateAction,
  voidSignatureDocumentAction, type SignatureAdminActionState,
} from "@/app/admin/signatures/actions";
import { signatureActionPolicy, type SignatureActionKey } from "@/lib/signatures/action-policy";
import { defaultSignatureExpirationDateInput } from "@/lib/signatures/admin-ux";
import { SignatureActionDialog, SignatureActionsMenu, SignatureMenuItem } from "./SignatureActionsMenu";

const INITIAL: SignatureAdminActionState = { ok: false, message: "" };
type DialogName = "duplicate" | "correct" | "cancel" | "archive" | "restore" | "delete" | "template" | null;
function Result({ state }: { state: SignatureAdminActionState }) { return state.message ? <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-700"}`} aria-live="polite">{state.message}</p> : null; }
function FormShell({ children }: { children: ReactNode }) { return <div className="grid gap-4">{children}</div>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="grid gap-1.5 text-sm font-semibold text-slate-800"><span>{label}</span>{children}</label>; }

export default function SignatureDocumentActions({ documentId, title, status, operationallyHidden, sourceAvailable, deletionEligible, detailHref }: {
  documentId: string; title: string; status: string; operationallyHidden: boolean; sourceAvailable: boolean;
  deletionEligible: boolean;
  /** On a list card, action links lead to the matching detail surface. */
  detailHref?: string;
}) {
  const [dialog, setDialog] = useState<DialogName>(null);
  const [duplicateState, duplicate, duplicatePending] = useActionState(duplicateSignatureRequestAction, INITIAL);
  const [correctState, correct, correctPending] = useActionState(correctSignatureRequestAction, INITIAL);
  const [voidState, voidAction, voidPending] = useActionState(voidSignatureDocumentAction, INITIAL);
  const [archiveState, archive, archivePending] = useActionState(archiveSignatureDraftAction, INITIAL);
  const [restoreState, restore, restorePending] = useActionState(restoreSignatureRequestAction, INITIAL);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteSignatureDraftAction, INITIAL);
  const [templateState, templateAction, templatePending] = useActionState(saveSignatureTemplateAction, INITIAL);
  const actions = new Set<SignatureActionKey>(signatureActionPolicy({ status, operationallyHidden, sourceAvailable, deletionEligible }));
  const anchor = (fragment: string) => detailHref ? `${detailHref}${fragment}` : fragment;

  return <section id="acciones" aria-label="Acciones de la solicitud" className="flex justify-end">
    <SignatureActionsMenu>
      <Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={anchor(actions.has("edit") ? "#preparacion" : "#resumen")}><Eye aria-hidden="true" size={17}/><span>{actions.has("edit") ? "Editar" : "Ver"}</span></Link>
      {(actions.has("resend") || actions.has("remind")) && <Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={anchor("#destinatarios")}><RotateCcw aria-hidden="true" size={17}/><span>Reenviar o recordar</span></Link>}
      {sourceAvailable && <Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={`/admin/signatures/${documentId}/source`}><Download aria-hidden="true" size={17}/><span>Descargar PDF original</span></Link>}
      {status === "completed" && <><Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={`/admin/signatures/${documentId}/final`}><Download aria-hidden="true" size={17}/><span>Descargar PDF firmado</span></Link><Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={`/admin/signatures/${documentId}/certificate`}><Download aria-hidden="true" size={17}/><span>Descargar certificado</span></Link></>}
      {actions.has("history") && <Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={anchor("#historial")}><History aria-hidden="true" size={17}/><span>Ver historial</span></Link>}
      {actions.has("advanced") && <Link role="menuitem" data-close-menu="true" className="signature-actions-item" href={anchor("#detalles-avanzados")}><Settings2 aria-hidden="true" size={17}/><span>Detalles avanzados</span></Link>}
      {actions.has("duplicate") && <SignatureMenuItem icon={<Copy size={17}/>} onSelect={() => setDialog("duplicate")}>Duplicar</SignatureMenuItem>}
      {sourceAvailable && <SignatureMenuItem icon={<FilePenLine size={17}/>} onSelect={() => setDialog("template")}>Guardar como plantilla</SignatureMenuItem>}
      {actions.has("correct") && <SignatureMenuItem icon={<FilePenLine size={17}/>} onSelect={() => setDialog("correct")}>Corregir</SignatureMenuItem>}
      {actions.has("archive") && <SignatureMenuItem icon={<Archive size={17}/>} onSelect={() => setDialog("archive")}>Archivar</SignatureMenuItem>}
      {actions.has("restore") && <SignatureMenuItem icon={<RotateCcw size={17}/>} onSelect={() => setDialog("restore")}>Desarchivar</SignatureMenuItem>}
      {actions.has("cancel") && <div className="signature-actions-separator"><SignatureMenuItem danger icon={<Ban size={17}/>} onSelect={() => setDialog("cancel")}>Cancelar solicitud</SignatureMenuItem></div>}
      {actions.has("delete") && <div className="signature-actions-separator"><SignatureMenuItem danger icon={<Trash2 size={17}/>} onSelect={() => setDialog("delete")}>Eliminar definitivamente</SignatureMenuItem></div>}
    </SignatureActionsMenu>

    <SignatureActionDialog open={dialog === "duplicate"} onClose={() => setDialog(null)} title="Duplicar solicitud" description="Copia PDF, roles, campos y ruta; nunca firmas, valores, tokens ni sesiones. La nueva fecha se propone a 30 días y puedes cambiarla."><form action={duplicate}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Título"><input className="input-premium" name="title" defaultValue={`Copia de ${title}`} required/></Field><Field label="Expira"><input className="input-premium" name="expiresOn" type="date" min={defaultSignatureExpirationDateInput()} defaultValue={defaultSignatureExpirationDateInput()} required/></Field><button className="btn-primary justify-self-start" disabled={duplicatePending}>Duplicar solicitud</button><Result state={duplicateState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "correct"} onClose={() => setDialog(null)} title="Corregir solicitud" description="Crea un borrador vinculado; la solicitud original conserva su evidencia y auditoría."><form action={correct}><FormShell><input name="documentId" type="hidden" value={documentId}/><input name="title" type="hidden" value={`Corrección — ${title}`}/><Field label="Expira"><input className="input-premium" name="expiresOn" type="date" min={defaultSignatureExpirationDateInput()} defaultValue={defaultSignatureExpirationDateInput()} required/></Field><button className="btn-primary justify-self-start" disabled={correctPending}>Preparar corrección</button><Result state={correctState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "cancel"} onClose={() => setDialog(null)} danger title="Cancelar solicitud" description="Revoca los accesos pendientes y conserva la participación y evidencia ya registradas. Puedes añadir una nota opcional."><form action={voidAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nota opcional"><textarea className="input-premium min-h-20" name="reason" maxLength={500}/></Field><button className="signature-danger-button" disabled={voidPending}>Cancelar solicitud</button><Result state={voidState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "archive"} onClose={() => setDialog(null)} title="Archivar" description="Oculta la solicitud de Todos y conserva su estado, acceso y evidencia. Archivar una solicitud activa no cancela las firmas pendientes."><form action={archive}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nota opcional"><textarea className="input-premium min-h-20" name="reason" maxLength={500}/></Field><button className="btn-primary justify-self-start" disabled={archivePending}>Archivar</button><Result state={archiveState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "restore"} onClose={() => setDialog(null)} title="Desarchivar" description="Devuelve la solicitud a Todos y conserva su estado original y evidencia."><form action={restore}><FormShell><input name="documentId" type="hidden" value={documentId}/><input name="reason" type="hidden" value="Restaurado a la vista operativa por el administrador"/><button className="btn-primary justify-self-start" disabled={restorePending}>Desarchivar</button><Result state={restoreState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "delete"} onClose={() => setDialog(null)} danger title="Eliminar definitivamente" description="Se eliminarán los archivos exclusivos que la política permita retirar y se conservará el registro administrativo mínimo. Descarga antes los documentos que necesites conservar; esta acción no se puede deshacer."><form action={deleteAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nota opcional"><textarea className="input-premium min-h-20" name="reason" maxLength={500}/></Field><label className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-950"><input className="mt-1" name="deleteAcknowledged" type="checkbox" value="true" required/><span>Confirmo que deseo eliminar definitivamente esta solicitud.</span></label><button className="signature-danger-button" disabled={deletePending}>Eliminar definitivamente</button><Result state={deleteState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog open={dialog === "template"} onClose={() => setDialog(null)} title="Guardar como plantilla" description="Guarda el PDF original, los campos y la ruta. No incluye firmantes reales, firmas ni consentimientos."><form action={templateAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nombre"><input className="input-premium" name="name" defaultValue={title} maxLength={200} required/></Field><Field label="Descripción opcional"><textarea className="input-premium min-h-20" name="description" maxLength={500}/></Field><button className="btn-primary justify-self-start" disabled={templatePending}>Guardar plantilla</button><Result state={templateState}/></FormShell></form></SignatureActionDialog>
  </section>;
}
