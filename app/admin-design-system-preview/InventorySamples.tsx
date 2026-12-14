import { Clock3, FileText, House, Layers3 } from "lucide-react";
import { AdminMetricCard, AdminMetricGroup, type AdminTone } from "@/components/admin/AdminDesign";
import { AdminCard, EmptyState } from "@/components/admin/AdminUI";
import StatusBadge from "@/components/admin/StatusBadge";
import { ActionExamples } from "./ActionExamples";
import styles from "./Gallery.module.css";

type InventoryRecord = {
  title: string;
  kind: string;
  location: string;
  status: string;
  tone: AdminTone;
  price: string;
  added: string;
};

export const records: readonly InventoryRecord[] = [
  { title: "Residencia Mirador", kind: "Casa", location: "San Juan", status: "Disponible", tone: "positive", price: "$315,000", added: "2026-11-23" },
  { title: "Apartamento Vista Serena", kind: "Apartamento", location: "Caguas", status: "Bajo contrato", tone: "info", price: "$189,000", added: "2026-11-20" },
  { title: "Local de muestra con nombre largo en el centro urbano", kind: "Comercial", location: "Arecibo", status: "Próximamente", tone: "pending", price: "$242,000", added: "2026-11-12" },
];

export function InventoryMetrics({ sampleTotals = false }: { sampleTotals?: boolean }) {
  return (
    <AdminMetricGroup label="Resumen del inventario de ejemplo">
      <AdminMetricCard label="Total" value={sampleTotals ? records.length : 24} icon={<Layers3 />} detail="En inventario" />
      <AdminMetricCard label="Disponibles" value={sampleTotals ? records.filter((record) => record.status === "Disponible").length : 18} icon={<House />} detail="Listadas para consulta" />
      <AdminMetricCard label="Bajo contrato" value={sampleTotals ? records.filter((record) => record.status === "Bajo contrato").length : 4} icon={<FileText />} />
      <AdminMetricCard label="Próximamente" value={sampleTotals ? records.filter((record) => record.status === "Próximamente").length : 2} icon={<Clock3 />} />
    </AdminMetricGroup>
  );
}

export function PropertyRecords({ items = records }: { items?: readonly InventoryRecord[] }) {
  if (items.length === 0) return <EmptyState title="Sin propiedades coincidentes" description="Prueba otra búsqueda o limpia los filtros." />;

  return (
    <AdminCard className={styles.recordList}>
      <div className={styles.listHeading} aria-hidden="true">
        <span>Propiedad</span><span>Estado</span><span>Precio</span><span />
      </div>
      <ul aria-label="Propiedades de ejemplo" role="list">
        {items.map((record) => (
          <li className={styles.inventoryRow} key={record.title}>
            <div className={styles.rowIdentity}>
              <span className={styles.recordIcon} aria-hidden="true"><House /></span>
              <div className="min-w-0">
                <h3>{record.title}</h3>
                <p className={styles.caption}>{record.kind} · {record.location}</p>
              </div>
            </div>
            <div className={styles.recordStatus}><StatusBadge tone={record.tone}>{record.status}</StatusBadge></div>
            <strong className={styles.recordPrice}><span className="sr-only">Precio </span>{record.price}</strong>
            <div className={styles.rowAction}>
              <ActionExamples compact label={`Acciones de ${record.title}`} />
            </div>
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}
