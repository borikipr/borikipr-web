"use client";
import design from "@/components/admin/AdminDesign.module.css";

import Link from "next/link";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { Archive, Ban, Download, Eye, FilePenLine, History, RotateCcw, Settings2, Trash2 } from "lucide-react";
import {
  archiveSignatureDraftAction, correctSignatureRequestAction, deleteSignatureDraftAction,
  restoreSignatureRequestAction, saveSignatureTemplateAction,
  voidSignatureDocumentAction, type SignatureAdminActionState,
} from "@/app/admin/signatures/actions";
import { signatureActionPolicy, type SignatureActionKey } from "@/lib/signatures/action-policy";
import { defaultSignatureExpirationDateInput } from "@/lib/signatures/admin-ux";
import { AdminActionsMenu, AdminMenuItem } from "@/components/admin/AdminActionsMenu";
import { SignatureActionDialog } from "./SignatureActionsMenu";

const INITIAL: SignatureAdminActionState = { ok: false, message: "" };
type DialogName = "correct" | "cancel" | "archive" | "restore" | "delete" | "template" | null;
function Result({ state }: { state: SignatureAdminActionState }) { return state.message ? <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-700"}`} aria-live="polite">{state.message}</p> : null; }
function FormShell({ children }: { children: ReactNode }) { return <div className="grid gap-4">{children}</div>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="grid gap-1.5 text-sm font-semibold text-slate-800"><span>{label}</span>{children}</label>; }

export default function SignatureDocumentActions({ documentId, title, status, operationallyHidden, sourceAvailable, deletionEligible, detailHref }: {
  documentId: string; title: string; status: string; operationallyHidden: boolean; sourceAvailable: boolean;
  deletionEligible: boolean;
  /** On a list card, action links lead to the matching detail surface. */
  detailHref?: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<DialogName>(null);
  const [correctState, correct, correctPending] = useActionState(correctSignatureRequestAction, INITIAL);
  const [voidState, voidAction, voidPending] = useActionState(voidSignatureDocumentAction, INITIAL);
  const [archiveState, archive, archivePending] = useActionState(archiveSignatureDraftAction, INITIAL);
  const [restoreState, restore, restorePending] = useActionState(restoreSignatureRequestAction, INITIAL);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteSignatureDraftAction, INITIAL);
  const [templateState, templateAction, templatePending] = useActionState(saveSignatureTemplateAction, INITIAL);
  const actions = new Set<SignatureActionKey>(signatureActionPolicy({ status, operationallyHidden, sourceAvailable, deletionEligible }));
  const anchor = (fragment: string) => detailHref ? `${detailHref}${fragment}` : fragment;

  return <section id="acciones" aria-label="Acciones de la solicitud" className="flex justify-end">
    <AdminActionsMenu appearance="workspace" label="Acciones" triggerRef={trigger}>
      <Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={anchor(actions.has("edit") ? "#preparacion" : "#resumen")}><Eye aria-hidden="true" size={17}/><span>{actions.has("edit") ? "Editar" : "Ver"}</span></Link>
      {(actions.has("resend") || actions.has("remind")) && <Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={anchor("#destinatarios")}><RotateCcw aria-hidden="true" size={17}/><span>Reenviar o recordar</span></Link>}
      {sourceAvailable && <Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={`/admin/signatures/${documentId}/source`}><Download aria-hidden="true" size={17}/><span>Descargar PDF original</span></Link>}
      {status === "completed" && <><Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={`/admin/signatures/${documentId}/final`}><Download aria-hidden="true" size={17}/><span>Descargar PDF firmado</span></Link><Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={`/admin/signatures/${documentId}/certificate`}><Download aria-hidden="true" size={17}/><span>Descargar certificado</span></Link></>}
      {actions.has("history") && <Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={anchor("#historial")}><History aria-hidden="true" size={17}/><span>Ver historial</span></Link>}
      {actions.has("advanced") && <Link role="menuitem" data-close-menu="true" className="admin-actions-item" href={anchor("#detalles-avanzados")}><Settings2 aria-hidden="true" size={17}/><span>Detalles avanzados</span></Link>}
      {sourceAvailable && <AdminMenuItem icon={<FilePenLine size={17}/>} onSelect={() => setDialog("template")}>Guardar como plantilla</AdminMenuItem>}
      {actions.has("correct") && <AdminMenuItem icon={<FilePenLine size={17}/>} onSelect={() => setDialog("correct")}>Corregir</AdminMenuItem>}
      {actions.has("archive") && <AdminMenuItem icon={<Archive size={17}/>} onSelect={() => setDialog("archive")}>Archivar</AdminMenuItem>}
      {actions.has("restore") && <AdminMenuItem icon={<RotateCcw size={17}/>} onSelect={() => setDialog("restore")}>Desarchivar</AdminMenuItem>}
      {actions.has("cancel") && <div><hr role="separator" /><AdminMenuItem danger icon={<Ban size={17}/>} onSelect={() => setDialog("cancel")}>Cancelar solicitud</AdminMenuItem></div>}
      {actions.has("delete") && <div><hr role="separator" /><AdminMenuItem danger icon={<Trash2 size={17}/>} onSelect={() => setDialog("delete")}>Eliminar definitivamente</AdminMenuItem></div>}
    </AdminActionsMenu>

    <SignatureActionDialog returnFocus={trigger} open={dialog === "correct"} onClose={() => setDialog(null)} title="Corregir solicitud" description="Crea un borrador vinculado; la solicitud original conserva su evidencia y auditoría."><form action={correct}><FormShell><input name="documentId" type="hidden" value={documentId}/><input name="title" type="hidden" value={`Corrección — ${title}`}/><Field label="Expira"><input className={design.control} name="expiresOn" type="date" min={defaultSignatureExpirationDateInput()} defaultValue={defaultSignatureExpirationDateInput()} required/></Field><button data-variant="primary" className={`${design.button} justify-self-start`} disabled={correctPending}>Preparar corrección</button><Result state={correctState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog returnFocus={trigger} open={dialog === "cancel"} onClose={() => setDialog(null)} danger title="Cancelar solicitud" description="Revoca los accesos pendientes y conserva la participación y evidencia ya registradas. Puedes añadir una nota opcional."><form action={voidAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nota opcional"><textarea className={`${design.control} min-h-20`} name="reason" maxLength={500}/></Field><button data-variant="danger" className={design.button} disabled={voidPending}>Cancelar solicitud</button><Result state={voidState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog returnFocus={trigger} open={dialog === "archive"} onClose={() => setDialog(null)} title="Archivar" description="Oculta la solicitud de Todos y conserva su estado, acceso y evidencia. Archivar una solicitud activa no cancela las firmas pendientes."><form action={archive}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nota opcional"><textarea className={`${design.control} min-h-20`} name="reason" maxLength={500}/></Field><button data-variant="primary" className={`${design.button} justify-self-start`} disabled={archivePending}>Archivar</button><Result state={archiveState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog returnFocus={trigger} open={dialog === "restore"} onClose={() => setDialog(null)} title="Desarchivar" description="Devuelve la solicitud a Todos y conserva su estado original y evidencia."><form action={restore}><FormShell><input name="documentId" type="hidden" value={documentId}/><input name="reason" type="hidden" value="Restaurado a la vista operativa por el administrador"/><button data-variant="primary" className={`${design.button} justify-self-start`} disabled={restorePending}>Desarchivar</button><Result state={restoreState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog returnFocus={trigger} open={dialog === "delete"} onClose={() => setDialog(null)} danger title="Eliminar definitivamente" description={`Se eliminará “${title}” y sus archivos asociados. Esta acción no se puede deshacer.${status === "completed" ? " Descarga antes los documentos que necesites conservar." : ""}`}><form action={deleteAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><input name="reason" type="hidden" value=""/><button data-variant="danger" className={design.button} disabled={deletePending}>Eliminar definitivamente</button><button type="button" data-variant="outline" className={`${design.button} justify-self-start`} onClick={() => setDialog(null)} disabled={deletePending}>Cancelar</button><Result state={deleteState}/></FormShell></form></SignatureActionDialog>
    <SignatureActionDialog returnFocus={trigger} open={dialog === "template"} onClose={() => setDialog(null)} title="Guardar como plantilla" description="Guarda el PDF original, los campos y la ruta. No incluye firmantes reales, firmas ni consentimientos."><form action={templateAction}><FormShell><input name="documentId" type="hidden" value={documentId}/><Field label="Nombre"><input className={design.control} name="name" defaultValue={title} maxLength={200} required/></Field><Field label="Descripción opcional"><textarea className={`${design.control} min-h-20`} name="description" maxLength={500}/></Field><button data-variant="primary" className={`${design.button} justify-self-start`} disabled={templatePending}>Guardar plantilla</button><Result state={templateState}/></FormShell></form></SignatureActionDialog>
  </section>;
}
