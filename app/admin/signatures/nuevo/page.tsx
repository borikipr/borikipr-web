import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import SignatureStepProgress from "@/components/admin/signatures/SignatureStepProgress";
import { getAdminSession } from "@/lib/admin/auth";
import { requireModuleAccess } from "@/lib/admin/access-context";
import { sql } from "@/lib/db";
import { createSignatureAdminRepository } from "@/lib/signatures/admin-repository";
import { createPostgresSignatureDatabase } from "@/lib/signatures/domain/database";
import { listSignatureBrokerCandidates } from "@/lib/signatures/broker-candidates";
import NewSignatureDraftForm from "./NewSignatureDraftForm";

export default async function NewSignatureDraftPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  await requireModuleAccess("signatures", "manage");
  const repository=createSignatureAdminRepository(createPostgresSignatureDatabase(sql));
  const options=await repository.linkageOptions();
  const brokerCandidates=await listSignatureBrokerCandidates(createPostgresSignatureDatabase(sql), session.id);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Puerto_Rico", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const localDate = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const minimumExpirationDate = `${localDate.year}-${localDate.month}-${localDate.day}`;
  return <AdminPageShell>
    <div className="signature-new-document-page">
      <AdminPageHeader breadcrumbs={[{href:"/admin",label:"Admin"},{href:"/admin/signatures",label:"Firmas"},{label:"Nuevo documento"}]} eyebrow="Firmas · Nuevo documento" title="Sube el documento" description="Elige el PDF y completa los datos básicos. Nada se enviará hasta que revises la solicitud." />
      <SignatureStepProgress current={1} />
      <section className="signature-start-options" aria-label="Cómo comenzar"><Link className="signature-start-option" href="/admin/signatures/plantillas"><span>Opción rápida</span><strong>Usar plantilla</strong><small>Reutiliza PDF, roles, campos y ruta.</small></Link><div className="signature-start-option is-active"><span>Estás aquí</span><strong>Subir PDF</strong><small>Comienza desde un documento nuevo.</small></div></section>
      <NewSignatureDraftForm brokerCandidates={brokerCandidates} leads={options.leads} groups={options.groups} minimumExpirationDate={minimumExpirationDate} />
    </div>
  </AdminPageShell>;
}
