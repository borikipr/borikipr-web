"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import AdminFooter from "@/components/admin/AdminFooter";
import AdminShell from "@/components/admin/AdminShell";
import { AdminButton, AdminDesignScope, AdminField } from "@/components/admin/AdminDesign";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import { SectionHeader } from "@/components/admin/AdminUI";
import design from "@/components/admin/AdminDesign.module.css";
import { Filters } from "./InteractiveExamples";
import { InventoryMetrics, PropertyRecords, records } from "./InventorySamples";
import styles from "./Gallery.module.css";

const gallery = "/admin-design-system-preview";

export default function InventoryPreview() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const createTrigger = useRef<HTMLButtonElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const query = (filters.q ?? "").toLocaleLowerCase("es");
  const filtered = records.filter((record) => (
    (!query || `${record.title} ${record.location}`.toLocaleLowerCase("es").includes(query)) &&
    (!filters.estado || record.status === filters.estado) &&
    (!filters.tipo || record.kind === filters.tipo) &&
    (!filters.desde || record.added >= filters.desde)
  ));

  return (
    <div className="admin-app flex min-h-screen flex-col">
      <AdminShell
        displayName="Cuenta de prueba"
        allowedModules={["properties", "leads", "signatures", "testimonials", "analytics"]}
        showTeam
        footer={<AdminFooter />}
        logoutAction={async () => { window.location.assign(gallery); }}
      >
        <AdminDesignScope>
          <div className={styles.gallery} data-integrated-preview>
            <AdminPageShell>
              <AdminPageHeader
                title="Inventario de propiedades"
                eyebrow="Vista integrada · Datos ficticios"
                description="Consulta el estado de cada propiedad y organiza el inventario."
                breadcrumbs={[{ label: "Galería", href: gallery }, { label: "Propiedades" }]}
                actions={
                  <>
                    <a href={gallery} className={design.button} data-variant="outline"><ArrowLeft aria-hidden="true" />Galería</a>
                    <AdminButton ref={createTrigger} icon={<Plus />} onClick={() => setCreating(true)}>Nueva propiedad</AdminButton>
                  </>
                }
              />
              <InventoryMetrics sampleTotals />
              <Filters onApply={setFilters} resultCount={filtered.length} />
              <section aria-label="Inventario ficticio" className={styles.inventoryResults}>
                <SectionHeader title="Propiedades" />
                <PropertyRecords items={filtered} />
              </section>
              <AdminDialog
                open={creating}
                onClose={() => setCreating(false)}
                title="Nueva propiedad de ejemplo"
                description="Esta vista local permite revisar el formulario de alta con datos ficticios."
                initialFocus={titleInput}
                returnFocus={createTrigger}
              >
                <AdminField id="preview-property-title" label="Título">
                  {(control) => <input {...control} ref={titleInput} placeholder="Nombre de ejemplo" />}
                </AdminField>
                <div className={design.actions}>
                  <AdminButton variant="outline" onClick={() => setCreating(false)}>Cerrar vista de alta</AdminButton>
                </div>
              </AdminDialog>
            </AdminPageShell>
          </div>
        </AdminDesignScope>
      </AdminShell>
    </div>
  );
}
