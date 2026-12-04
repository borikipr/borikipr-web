"use client";

import { useRef, useState } from "react";
import { Archive, ArchiveRestore, Ban, Copy, Download, Eye, History, Pencil, RotateCcw, Settings2, Trash2 } from "lucide-react";
import AdminAlert from "@/components/admin/AdminAlert";
import { AdminActionsMenu, AdminMenuItem } from "@/components/admin/AdminActionsMenu";
import { AdminButton, AdminField } from "@/components/admin/AdminDesign";
import { AdminDialog } from "@/components/admin/AdminDialog";
import design from "@/components/admin/AdminDesign.module.css";

const signatureActions = [
  { label: "Editar", icon: Pencil, cases: ["borrador"] },
  { label: "Ver", icon: Eye, cases: ["activa", "completada", "archivada"] },
  { label: "Reenviar o recordar", icon: RotateCcw, cases: ["activa"] },
  { label: "Descargar PDF original", icon: Download, cases: ["borrador", "activa", "completada", "archivada"] },
  { label: "Descargar PDF firmado", icon: Download, cases: ["completada"] },
  { label: "Descargar certificado", icon: Download, cases: ["completada"] },
  { label: "Ver historial", icon: History, cases: ["activa", "completada", "archivada"] },
  { label: "Detalles avanzados", icon: Settings2, cases: ["completada"] },
  { label: "Guardar como plantilla", icon: Copy, cases: ["borrador", "activa", "completada", "archivada"], dialog: "Nombre de la plantilla" },
  { label: "Corregir", icon: Pencil, cases: ["activa"], dialog: "Fecha de expiración", type: "date" },
  { label: "Archivar", icon: Archive, cases: ["borrador", "activa", "completada"], dialog: "Nota opcional" },
  { label: "Desarchivar", icon: ArchiveRestore, cases: ["archivada"], dialog: "" },
  { label: "Cancelar solicitud", icon: Ban, cases: ["activa"], dialog: "Nota opcional", danger: true },
  { label: "Eliminar definitivamente", icon: Trash2, cases: ["borrador", "archivada"], dialog: "", danger: true },
];

type DemoDialog = Pick<(typeof signatureActions)[number], "label" | "danger" | "dialog" | "type">;
const deleteExample: DemoDialog = { label: "Eliminar registro de ejemplo", danger: true };

export function ActionExamples({ signature = false, label = "Acciones del registro", compact = false, direct = false }: {
  signature?: boolean;
  label?: string;
  compact?: boolean;
  direct?: boolean;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [scenario, setScenario] = useState("catalogo");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<DemoDialog | null>(null);

  return (
    <div className="grid min-w-0 justify-items-start gap-3">
      {signature && (
        <AdminField id="signature-scenario" label="Ejemplo de solicitud">
          {(control) => (
            <select {...control} value={scenario} onChange={(event) => { setScenario(event.target.value); setNotice(""); }}>
              <option value="catalogo">Catálogo de las 14 acciones</option>
              <option value="borrador">Borrador elegible de ejemplo</option>
              <option value="activa">Solicitud activa de ejemplo</option>
              <option value="completada">Completada de ejemplo</option>
              <option value="archivada">Archivada elegible de ejemplo</option>
              <option value="lectura">Solo lectura</option>
            </select>
          )}
        </AdminField>
      )}
      {direct ? (
        <AdminButton ref={triggerRef} variant="danger" icon={<Trash2 />} onClick={() => setDialog(deleteExample)}>{label}</AdminButton>
      ) : (!signature || scenario !== "lectura") ? (
        <AdminActionsMenu appearance="workspace" triggerRef={triggerRef} label={label} compact={compact}>
          {signature ? signatureActions.filter((action) => scenario === "catalogo" || action.cases.includes(scenario)).map((action, index, visible) => {
            const Icon = action.icon;
            return (
              <div key={action.label} role="none">
                {action.danger && !visible[index - 1]?.danger && <hr role="separator" />}
                {action.dialog !== undefined ? (
                  <AdminMenuItem danger={action.danger} icon={<Icon size={17} />} onSelect={() => setDialog(action)}>{action.label}</AdminMenuItem>
                ) : (
                  <a
                    href="#resultado-firmas"
                    role="menuitem"
                    className="admin-actions-item"
                    onClick={(event) => {
                      event.preventDefault();
                      setNotice(`${action.label} · vista de ejemplo.`);
                    }}
                  >
                    <span aria-hidden="true"><Icon size={17} /></span><span>{action.label}</span>
                  </a>
                )}
              </div>
            );
          }) : (
            <>
              <AdminMenuItem icon={<Eye size={17} />} onSelect={() => setDialog({ label: "Detalle de ejemplo" })}>Ver detalle</AdminMenuItem>
              <AdminMenuItem icon={<Copy size={17} />} onSelect={() => setNotice("Referencia ficticia seleccionada.")}>Seleccionar referencia</AdminMenuItem>
              <AdminMenuItem softDisabled icon={<Archive size={17} />} onSelect={() => {}}>Archivar (no disponible)</AdminMenuItem>
              <hr role="separator" />
              <AdminMenuItem danger icon={<Trash2 size={17} />} onSelect={() => setDialog(deleteExample)}>
                Eliminar registro de ejemplo
              </AdminMenuItem>
            </>
          )}
        </AdminActionsMenu>
      ) : <AdminAlert tone="neutral">Vista de lectura. Las acciones de gestión están reservadas al rol correspondiente.</AdminAlert>}
      <div className={notice ? undefined : "sr-only"} id={signature ? "resultado-firmas" : undefined} aria-live="polite">{notice}</div>
      <AdminDialog
        open={Boolean(dialog)}
        danger={dialog?.danger}
        title={dialog?.label ?? "Acciones"}
        description="Demostración con un registro ficticio."
        onClose={() => setDialog(null)}
        initialFocus={cancelRef}
        returnFocus={triggerRef}
      >
        {dialog?.dialog && (
          <AdminField id={`dialog-field-${label.replace(/\s+/g, "-")}`} label={dialog.dialog}>
            {(control) => <input {...control} type={dialog.type ?? "text"} />}
          </AdminField>
        )}
        <div className={design.actions}>
          <AdminButton ref={cancelRef} variant="outline" onClick={() => setDialog(null)}>Cancelar</AdminButton>
          <AdminButton variant={dialog?.danger ? "danger" : "primary"} onClick={() => {
            setNotice("Confirmación simulada.");
            setDialog(null);
          }}>Confirmar simulación</AdminButton>
        </div>
      </AdminDialog>
    </div>
  );
}
