"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminButton } from "@/components/admin/AdminDesign";
import { Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react";
import { AdminActionsMenu, AdminMenuItem } from "@/components/admin/AdminActionsMenu";
import {
  deleteTestimonioAction,
  updateTestimonioActivoAction,
  toggleTestimonioDestacadoAction,
} from "./actions";

type Props = {
  id: string;
  nombre: string;
  activoActual: boolean;
  destacadoActual: boolean;
};

export default function TestimonioRowActions({
  id,
  nombre,
  activoActual,
  destacadoActual,
}: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);

  const handleActivoChange = (nextActivo: boolean) => {
    const formData = new FormData();
    formData.set("id", id);
    formData.set("activo", String(nextActivo));

    startTransition(async () => {
      try {
        await updateTestimonioActivoAction(formData);
        router.refresh();
      } catch (error) {
        console.error(error);
        alert("No se pudo actualizar el estado.");
      }
    });
  };

  const handleDelete = () => {
    const formData = new FormData();
    formData.set("id", id);
    formData.set("confirmacion", "BORRAR");

    startTransition(async () => {
      try {
        await deleteTestimonioAction(formData);
        setConfirmandoBorrado(false);
        router.push("/admin/testimonios?ok=deleted");
        requestAnimationFrame(() => document.getElementById("tipo-filter")?.focus());
        router.refresh();
      } catch (error) {
        console.error(error);
        alert("No se pudo borrar el testimonio.");
      }
    });
  };

  const handleToggleDestacado = () => {
    const formData = new FormData();
    formData.set("id", id);
    formData.set("destacado", String(!destacadoActual));

    startTransition(async () => {
      try {
        await toggleTestimonioDestacadoAction(formData);
        router.refresh();
      } catch (error) {
        console.error(error);
        alert("No se pudo actualizar el estado de destacado.");
      }
    });
  };

  return <>
    <AdminActionsMenu appearance="workspace" triggerRef={trigger} compact label={`Acciones de ${nombre}`}>
      <Link href={`/admin/testimonios/${id}/editar`} role="menuitem" className="admin-actions-item"><span aria-hidden="true"><Pencil size={16} /></span><span>Editar</span></Link>
      <AdminMenuItem icon={activoActual ? <EyeOff size={16} /> : <Eye size={16} />} onSelect={() => handleActivoChange(!activoActual)} disabled={isPending}>{activoActual ? "Ocultar del website" : "Publicar en el website"}</AdminMenuItem>
      <AdminMenuItem icon={<Star size={16} />} onSelect={handleToggleDestacado} disabled={isPending}>{destacadoActual ? "Quitar destacado" : "Marcar como destacado"}</AdminMenuItem>
      <div className="admin-actions-separator" role="separator" />
      <AdminMenuItem icon={<Trash2 size={16} />} danger onSelect={() => setConfirmandoBorrado(true)} disabled={isPending}>Eliminar</AdminMenuItem>
    </AdminActionsMenu>
    {confirmandoBorrado && <AdminDialog open initialFocus={cancel} returnFocus={trigger} onClose={() => { if (!isPending) setConfirmandoBorrado(false); }} danger title="Eliminar testimonio" description="Esta acción eliminará el testimonio y su referencia en el Admin. No se puede deshacer.">
      <div className="flex flex-wrap justify-end gap-3">
        <AdminButton ref={cancel} variant="outline" onClick={() => setConfirmandoBorrado(false)} disabled={isPending}>Cancelar</AdminButton>
        <AdminButton variant="danger" onClick={handleDelete} busy={isPending} busyLabel="Eliminando…">Eliminar testimonio</AdminButton>
      </div>
    </AdminDialog>}
  </>;
}
