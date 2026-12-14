import design from "@/components/admin/AdminDesign.module.css";
import SignatureStatusBadge from "@/components/admin/signatures/SignatureStatusBadge";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AdminPageHeader,
  AdminPageShell,
} from "@/components/admin/AdminPageShell";
import { EmptyState, FilterBar } from "@/components/admin/AdminUI";
import { getAdminAccessContext } from "@/lib/admin/access-context";
import { sql } from "@/lib/db";
import { createSignatureAdminRepository } from "@/lib/signatures/admin-repository";
import {
  signatureDeliveryLabel,
  signatureRequiresAttention,
  SIGNATURE_STATUS_LABELS,
} from "@/lib/signatures/admin-ux";
import { formatPuertoRicoDate } from "@/lib/puerto-rico-time";
import { createPostgresSignatureDatabase } from "@/lib/signatures/domain/database";
import SignatureDocumentActions from "@/components/admin/signatures/SignatureDocumentActions";
import { inspectSignatureDeletionEligibility } from "@/lib/signatures/draft-lifecycle";

const VIEWS = [
  { id: "all", label: "Todos" },
  { id: "drafts", label: "Borradores" },
  { id: "waiting", label: "Pendientes de firma" },
  { id: "completed", label: "Completados" },
  { id: "archived", label: "Archivados" },
] as const;

export default async function SignatureDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    documentType?: string;
    view?: string;
  }>;
}) {
  const access = await getAdminAccessContext();
  if (!access) redirect("/admin/login");
  const canManage = access.isAdminBaseline || access.moduleAccess.get("signatures") === "manage";
  const params = await searchParams;
  const view = VIEWS.some((item) => item.id === params.view)
    ? params.view!
    : "all";
  const database = createPostgresSignatureDatabase(sql);
  const repository = createSignatureAdminRepository(database);
  const rows = await repository.list({ ...params, view });
  const deletionEligibilityByDocument = canManage ? new Map(
    await Promise.all(rows.map(async (row) => [
      row.id,
      await inspectSignatureDeletionEligibility(database, row.id),
    ] as const)),
  ) : new Map();

  return (
    <AdminPageShell>
      <AdminPageHeader
        breadcrumbs={[{ href: "/admin", label: "Admin" }, { label: "Firmas" }]}
        eyebrow="Firmas"
        title="Solicitudes de firma"
        description="Prepara documentos, añade destinatarios, coloca campos y revisa antes de enviar. La configuración avanzada solo aparece cuando hace falta."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link data-variant="outline" className={design.button} href="/admin/signatures/plantillas">
              Plantillas
            </Link>
            {canManage ? <Link data-variant="primary" className={design.button} href="/admin/signatures/nuevo">
              Nuevo documento
            </Link> : null}
          </div>
        }
      />

      <FilterBar className="signature-directory-toolbar md:grid-cols-4">
        <nav
          aria-label="Vistas de solicitudes"
          className="signature-lifecycle-tabs md:col-span-4"
        >
          {VIEWS.map((item) => (
            <Link
              key={item.id}
              href={`/admin/signatures?view=${item.id}`}
              aria-current={view === item.id ? "page" : undefined}
              className={view === item.id ? "is-active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <nav className="signature-lifecycle-mobile-menu md:col-span-4" aria-label="Cambiar vista de solicitudes">
          <p><span>Vista</span><strong>{VIEWS.find((item) => item.id === view)?.label}</strong></p>
          <div>
            {VIEWS.map((item) => (
              <Link
                key={item.id}
                href={`/admin/signatures?view=${item.id}`}
                aria-current={view === item.id ? "page" : undefined}
                className={view === item.id ? "is-active" : ""}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <form className="contents" method="get">
          <input name="view" type="hidden" value={view} />
          <label className="md:col-span-2">
            <span className="text-sm font-semibold">Buscar</span>
            <input
              className={`${design.control} mt-2 w-full`}
              name="search"
              defaultValue={params.search}
              placeholder="Título, tipo, destinatario o correo"
            />
          </label>
          <label>
            <span className="text-sm font-semibold">Estado</span>
            <select
              className={`${design.control} mt-2 w-full`}
              name="status"
              defaultValue={params.status ?? "all"}
            >
              <option value="all">Todos</option>
              {Object.entries(SIGNATURE_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            data-variant="outline" className={`${design.button} self-end md:justify-self-start`}
            type="submit"
          >
            Aplicar filtros
          </button>
        </form>
      </FilterBar>

      <section aria-label="Lista de solicitudes" className="grid gap-4">
        {rows.length === 0 ? (
          <EmptyState
            title={
              view === "archived"
                ? "No hay solicitudes archivadas"
                : "Todavía no hay solicitudes en esta vista"
            }
            description={
              view === "all" ? "Comienza con un PDF y añade quién debe firmar." : "Prueba otro filtro o revisa las demás vistas."
            }
            action={
              canManage && view === "all" ? (
                <Link data-variant="primary" className={design.button} href="/admin/signatures/nuevo">
                  Nuevo documento
                </Link>
              ) : undefined
            }
          />
        ) : (
          rows.map((row) => {
            const attention = signatureRequiresAttention({
              status: row.status,
              deliveryStatus: row.last_delivery_status,
              expiresAt: row.expires_at,
            });
            const operationallyHidden = (row.status === "archived" && !row.deleted_at) || Boolean(row.operationally_hidden_at && !row.operationally_restored_at);
            const deletionEligibility = deletionEligibilityByDocument.get(row.id);
            return (
              <article className="signature-document-row" key={row.id}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 break-words text-lg font-semibold">
                      {row.title}
                    </h2>
                    <SignatureStatusBadge status={row.status} />
                    {operationallyHidden && row.status !== "archived" ? (
                      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700">Archivado</span>
                    ) : null}
                    {attention ? (
                      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                        Requiere atención
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    {row.status === "partially_signed" ||
                    row.status === "sent" ||
                    row.status === "viewed"
                      ? row.current_signer_label
                        ? `Esperando la firma de ${row.current_signer_label}`
                        : `${Number(row.completed_participant_count)} de ${Number(row.participant_count)} firmas completadas`
                      : `${Number(row.completed_participant_count)} de ${Number(row.participant_count)} firmas completadas`}
                  </p>
                  <dl className="admin-meta-grid mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt>Progreso</dt>
                      <dd>
                        {Number(row.completed_participant_count)} de{" "}
                        {Number(row.participant_count)} destinatarios
                      </dd>
                    </div>
                    <div>
                      <dt>Última actividad</dt>
                      <dd>
                        {formatPuertoRicoDate(row.updated_at)}
                      </dd>
                    </div>
                    <div>
                      <dt>Expiración</dt>
                      <dd>
                        {row.expires_at
                          ? formatPuertoRicoDate(row.expires_at)
                          : "Sin fecha"}
                      </dd>
                    </div>
                    <div>
                      <dt>Entrega</dt>
                      <dd>
                        {signatureDeliveryLabel(row.last_delivery_status)}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="grid gap-2 justify-self-start md:justify-self-end">
                  {canManage && row.status === "completed" && <div className="flex flex-wrap gap-2">
                    <Link data-variant="primary" className={design.button} href={`/admin/signatures/${row.id}/final`}>Descargar documento firmado</Link>
                    <Link data-variant="outline" className={design.button} href={`/admin/signatures/${row.id}/certificate`}>Descargar certificado</Link>
                  </div>}
                  {canManage ? <SignatureDocumentActions
                    documentId={row.id}
                    title={row.title}
                    status={row.status}
                    operationallyHidden={operationallyHidden}
                    sourceAvailable={row.source_available}
                    deletionEligible={Boolean(deletionEligibility?.eligible)}
                    detailHref={`/admin/signatures/${row.id}`}
                  /> : null}
                </div>
              </article>
            );
          })
        )}
      </section>
    </AdminPageShell>
  );
}
