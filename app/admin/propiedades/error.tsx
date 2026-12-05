"use client";

import AdminAlert from "@/components/admin/AdminAlert";
import { AdminButton } from "@/components/admin/AdminDesign";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export default function PropertyError({ retry }: { retry: () => void }) {
  return (
    <AdminPageShell>
      <AdminAlert tone="error" announce="assertive">No se pudo cargar esta vista de propiedades.</AdminAlert>
      <AdminButton variant="outline" onClick={retry}>Volver a intentar</AdminButton>
    </AdminPageShell>
  );
}
