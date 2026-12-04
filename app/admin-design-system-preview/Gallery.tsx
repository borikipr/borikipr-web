import { Building2, Check, ChevronRight, CircleAlert, ClipboardList, Clock3, FileText, FileUp, House, Layers3, Plus, Settings2, Trash2, UsersRound } from "lucide-react";
import AdminAlert from "@/components/admin/AdminAlert";
import {
  AdminButton, AdminDesignScope, AdminField, AdminIconButton, AdminMetricCard, AdminMetricGroup, AdminProgress,
  AdminSectionNav, AdminStepper, AdminTableFrame, type AdminTone,
} from "@/components/admin/AdminDesign";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import { AdminCard, DetailSection, EmptyState, FormSection, SectionHeader } from "@/components/admin/AdminUI";
import StatusBadge from "@/components/admin/StatusBadge";
import { ActionExamples } from "./ActionExamples";
import { Filters, FormExample } from "./InteractiveExamples";
import design from "@/components/admin/AdminDesign.module.css";
import styles from "./Gallery.module.css";

const anchors = [
  ["base", "Fundamentos"],
  ["estructura", "Estructura"],
  ["controles", "Controles"],
  ["formularios", "Formularios"],
  ["estados", "Estados"],
  ["acciones", "Menús"],
  ["registros", "Registros"],
  ["inventario", "Inventario"],
  ["gestion", "Gestión"],
  ["flujo", "Preparación"],
];

const tones: readonly [AdminTone, string][] = [
  ["neutral", "Archivado"], ["info", "Enviado"], ["positive", "Disponible"], ["success", "Completado"],
  ["pending", "Borrador"], ["warning", "Vence pronto"], ["error", "Error de entrega"],
  ["danger", "Acción irreversible"], ["disabled", "No disponible"],
];

const records = [
  { title: "Residencia Mirador", kind: "Casa", location: "San Juan", status: "Disponible", tone: "positive", price: "$315,000" },
  { title: "Apartamento Vista Serena", kind: "Apartamento", location: "Caguas", status: "Bajo contrato", tone: "info", price: "$189,000" },
  { title: "Local de muestra con nombre largo en el centro urbano", kind: "Comercial", location: "Arecibo", status: "Próximamente", tone: "pending", price: "$242,000" },
] as const;

function Metrics() {
  return <AdminMetricGroup label="Resumen del inventario de ejemplo">
    <AdminMetricCard label="Total" value="24" icon={<Layers3 />} detail="Propiedades en inventario" />
    <AdminMetricCard label="Disponibles" value="18" icon={<House />} detail="Listadas para consulta" />
    <AdminMetricCard label="Bajo contrato" value="4" icon={<FileText />} />
    <AdminMetricCard label="Próximamente" value="2" icon={<Clock3 />} />
  </AdminMetricGroup>;
}

function PropertyRecords() {
  return (
    <AdminCard className={styles.recordList}>
      <div className={styles.listHeading} aria-hidden="true">
        <span>Propiedad</span><span>Estado</span><span>Precio</span><span />
      </div>
      <ul aria-label="Propiedades de ejemplo">
        {records.map((record) => (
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

export default function Gallery({ followUps }: { followUps: boolean }) {
  return (
    <AdminDesignScope>
      <header className={styles.masthead}>
        <div className={styles.mastheadInner}>
          <strong>BORIKÍ ADMIN 2.2</strong>
          <p>Vista local · Datos ficticios</p>
        </div>
      </header>
      <div className={styles.gallery}><AdminPageShell>
        <div id="estructura" data-evidence="header">
          <AdminPageHeader
            title="Sistema de diseño administrativo"
            description="Componentes de Borikí para gestionar inventario, casos y documentos."
            eyebrow="Galería de componentes"
            breadcrumbs={[{ label: "Administración", href: "#estructura" }, { label: "Sistema de diseño" }]}
            actions={<a href="#inventario" className={`${design.button} no-underline`}>Ver inventario de ejemplo <ChevronRight aria-hidden="true" /></a>}
          />
        </div>
        <div className={styles.jumps}>
          <AdminSectionNav label="Secciones de la galería">
            {anchors.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
          </AdminSectionNav>
        </div>

        <section id="base" className={styles.section} data-evidence="foundation">
          <SectionHeader title="Fundamentos" description="Azul corporativo para acciones y oro para acentos sobre superficies claras." />
          <div className={styles.split}>
            <AdminCard className={styles.panel}>
              <h3 className="font-semibold">Paleta</h3>
              <div className={styles.swatches}>
                {([
                  ["Azul", "blue"], ["Azul oscuro", "blue-dark"], ["Oro", "gold"], ["Navy", "navy"],
                  ["Blanco", "white"], ["Negro", "black"], ["Gris", "gray"], ["Gris oscuro", "gray-dark"],
                ] as const).map(([label, token]) => (
                  <div key={token}><span style={{ background: `var(--admin-${token})` }} /><strong>{label}</strong></div>
                ))}
              </div>
              <div className={design.panelMuted}>Fondo atenuado para información auxiliar.</div>
            </AdminCard>
            <AdminCard className={styles.panel}>
              <h3 className="font-semibold">Escala tipográfica y espaciado</h3>
              <div>
                <p className="text-[length:var(--admin-page-title)] font-bold leading-tight">Título de página</p>
                <p className="text-[length:var(--admin-section-title)] font-semibold">Título de sección</p>
                <p>Texto de lectura y etiquetas</p>
                <p className={styles.caption}>Metadatos y ayuda de campo</p>
              </div>
              <div className={styles.scale} role="group" aria-label="Escala de espaciado en píxeles">
                {[4, 8, 12, 16, 20, 24, 32].map((space) => <div key={space}><span style={{ height: space }} />{space}</div>)}
              </div>
              <div className={design.actions} role="group" aria-label="Iconos de ejemplo">
                <Building2 width={22} aria-hidden="true" /><ClipboardList width={18} aria-hidden="true" /><Check width={16} aria-hidden="true" />
              </div>
            </AdminCard>
          </div>
        </section>

        <section className={styles.section} data-evidence="metrics">
          <SectionHeader title="Tarjetas y métricas" description="Las métricas se pueden presentar como tarjetas o como un grupo de inventario." />
          <Metrics />
          <div className={styles.split}>
            <AdminCard><AdminMetricCard label="Por revisar" value="08" icon={<ClipboardList />} detail="Registros ficticios de esta semana" /></AdminCard>
            <DetailSection title="Información del inventario" description="Panel informativo plegable">Los totales corresponden únicamente a esta vista de demostración.</DetailSection>
          </div>
        </section>

        <section id="controles" className={styles.section} data-evidence="controls">
          <SectionHeader title="Jerarquía de acciones" description="Los controles mantienen una altura común y foco visible." />
          <AdminCard className={styles.panel}>
            <div className={design.actions}>
              <a href="#inventario" className={design.button}><Plus aria-hidden="true" />Acción principal</a>
              <a href="#gestion" className={design.button} data-variant="secondary">Secundaria</a>
              <a href="#formularios" className={design.button} data-variant="outline">Contorno</a>
              <a href="#estados" className={design.button} data-variant="subtle">Discreta</a>
              <ActionExamples label="Ver acción destructiva" direct />
              <AdminIconButton icon={<Settings2 />} aria-label="Configuración de ejemplo no disponible" disabled />
              <AdminButton disabled>Deshabilitada</AdminButton>
              <AdminButton busy busyLabel="Procesando…">Guardar</AdminButton>
            </div>
          </AdminCard>
        </section>

        <section id="formularios" className={styles.section} data-evidence="forms">
          <SectionHeader title="Formularios" description="Las etiquetas, la ayuda y los errores están asociados al control nativo." />
          <AdminCard className={styles.panel}><FormExample /></AdminCard>
        </section>
        <section className={styles.section} data-evidence="filters">
          <SectionHeader title="Búsqueda y filtros" description="Los controles se redistribuyen según el ancho disponible." />
          <Filters />
        </section>

        <section id="estados" className={styles.section}>
          <SectionHeader title="Estados y avisos" description="Cada tono acompaña un rótulo que conserva el significado del módulo." />
          <AdminCard className={styles.panel}>
            <div className={design.actions} data-evidence="badges">
              {tones.map(([tone, label]) => <StatusBadge key={tone} tone={tone} icon={tone === "success" ? <Check /> : undefined}>{label}</StatusBadge>)}
            </div>
            <div className={styles.split} data-evidence="feedback">
              <AdminAlert tone="info">La vista muestra registros de ejemplo.</AdminAlert>
              <AdminAlert tone="success">La validación de ejemplo se completó.</AdminAlert>
              <AdminAlert tone="warning">Revisa los campos antes de continuar.</AdminAlert>
              <AdminAlert tone="error">No se pudo cargar el ejemplo.</AdminAlert>
            </div>
            <div className={styles.split}>
              <EmptyState title="Sin coincidencias" description="Ajusta la búsqueda o limpia los filtros." />
              <div className={design.panelMuted} role="status" aria-busy="true">
                <p className="mb-3 font-semibold">Cargando registros de ejemplo…</p>
                <div className={styles.skeleton} aria-hidden="true"><span /><span className="w-3/4" /><span className="w-2/3" /></div>
              </div>
            </div>
          </AdminCard>
        </section>

        <section id="acciones" className={styles.section}>
          <SectionHeader title="Menús y confirmaciones" description="Usa las flechas para recorrer el menú. Escape lo cierra y devuelve el foco al disparador." />
          <div className={styles.split}>
            <AdminCard className={styles.panel}>
              <h3 className="font-semibold">Acciones de registro</h3>
              <ActionExamples label="Acciones de ejemplo" />
            </AdminCard>
            <AdminCard className={styles.panel}>
              <h3 className="font-semibold">Acciones de Borikí Sign</h3>
              <p className={styles.caption}>El catálogo reúne las variantes visuales. El selector permite ver ejemplos por estado.</p>
              <ActionExamples signature label="Acciones de Firmas" />
            </AdminCard>
          </div>
        </section>

        <section id="registros" className={styles.section} data-evidence="records">
          <SectionHeader title="Presentación de registros" description="Tarjetas operativas y tablas con desplazamiento contenido." />
          <PropertyRecords />
          <AdminCard>
            <AdminTableFrame label="Tabla de inventario ficticio">
              <table className={design.table}>
                <caption className="sr-only">Inventario ficticio</caption>
                <thead><tr><th scope="col">Referencia</th><th scope="col">Municipio</th><th scope="col">Tipo</th><th scope="col">Estado</th><th scope="col" data-numeric>Precio</th></tr></thead>
                <tbody>{records.map((record) => <tr key={record.title}>
                  <th scope="row">{record.title}</th><td>{record.location}</td><td>{record.kind}</td>
                  <td><StatusBadge tone={record.tone}>{record.status}</StatusBadge></td><td data-numeric>{record.price}</td>
                </tr>)}</tbody>
              </table>
            </AdminTableFrame>
          </AdminCard>
        </section>

        <section id="inventario" className={styles.section} data-evidence="inventory">
          <SectionHeader title="Inventario de propiedades" description="Composición de ejemplo basada en el inventario de Propiedades." />
          <Metrics />
          <Filters />
          <PropertyRecords />
        </section>

        <section id="gestion" className={styles.section} data-evidence="management">
          <SectionHeader title="Gestión de casos" description="Composición de ejemplo para listados y seguimientos." />
          <AdminSectionNav label="Vistas de gestión" variant="segmented">
            <a href="?vista=casos#gestion" aria-current={!followUps ? "page" : undefined}>Casos</a>
            <a href="?vista=seguimientos#gestion" aria-current={followUps ? "page" : undefined}>Seguimientos</a>
            <span role="link" aria-disabled="true">Archivo</span>
          </AdminSectionNav>
          <Filters management />
          <AdminCard className={styles.recordList}>
            <div className={styles.managementRow}>
              <div className={styles.rowIdentity}>
                <span className={styles.recordIcon} aria-hidden="true"><UsersRound /></span>
                <div><h3>{followUps ? "Seguimiento de ejemplo" : "Caso de muestra"}</h3><p className={styles.caption}>Referencia DEMO-001</p></div>
              </div>
              <StatusBadge tone="pending">En revisión</StatusBadge>
              <ActionExamples compact label="Acciones del caso" />
            </div>
          </AdminCard>
        </section>

        <section id="flujo" className={styles.section} data-evidence="workflow">
          <SectionHeader title="Preparación de un documento" description="Composición de ejemplo basada en el flujo de Borikí Sign." />
          <AdminCard className={styles.panel}>
            <div data-evidence="stepper">
              <AdminStepper label="Progreso de preparación" steps={[
                { id: "documento", label: "Documento", state: "complete" },
                { id: "destinatarios", label: "Destinatarios", state: "complete" },
                { id: "campos", label: "Campos", state: "pending" },
                { id: "revisar", label: "Revisar", state: "invalid" },
                { id: "enviar", label: "Enviar", state: "disabled" },
              ]} current="campos" />
              <div className={styles.progressSummary}>
                <span aria-hidden="true">2 de 5 pasos completados</span>
                <AdminProgress label="Pasos completados" value={2} max={5} />
              </div>
            </div>
            <FormSection title="Documento de ejemplo">
              <div className={styles.documentFields}>
                <AdminField id="preview-document" label="Archivo local" help="El archivo seleccionado se mantiene en tu navegador.">
                  {(control) => <input {...control} type="file" accept="application/pdf" />}
                </AdminField>
                <AdminField id="preview-document-ref" label="Referencia" help="Identificador de solo lectura.">
                  {(control) => <input {...control} value="DEMO-001" readOnly />}
                </AdminField>
              </div>
            </FormSection>
            <AdminAlert tone="warning"><span className={design.actions}><CircleAlert size={18} aria-hidden="true" />Falta revisar un campo requerido.</span></AdminAlert>
            <div className={`${design.actions} ${styles.workflowActions}`}>
              <a href="#formularios" className={design.button} data-variant="outline">Ver formularios</a>
              <AdminButton icon={<FileUp />} disabled>Enviar</AdminButton>
              <AdminIconButton icon={<Trash2 />} variant="danger" disabled aria-label="Eliminar archivo no disponible" />
            </div>
          </AdminCard>
        </section>
      </AdminPageShell></div>
    </AdminDesignScope>
  );
}
