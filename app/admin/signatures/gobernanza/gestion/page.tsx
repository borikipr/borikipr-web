import design from "@/components/admin/AdminDesign.module.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import { requireSuperAdmin } from "@/lib/admin/access-context";
import { sql } from "@/lib/db";
import { SignatureClassificationManager } from "./SignatureClassificationManager";

export const dynamic = "force-dynamic";

export default async function SignatureClassificationManagementPage() {
  try { await requireSuperAdmin(); } catch { redirect("/admin/sin-acceso"); }
  const rows = await sql<{ id: string; document_type: string; document_scope: string | null; status: string; version_number: number; display_name: string | null; description: string | null; permitted_signing_use: string | null; approval_mode: string | null; approval_reference: string | null; created_at: Date }[]>`
    SELECT id::text,document_type,document_scope,status,version_number,display_name,description,
           permitted_signing_use,approval_mode,approval_reference,created_at
      FROM public.signature_document_type_approvals
     ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, created_at DESC
     LIMIT 100`;
  return <AdminPageShell>
    <AdminPageHeader breadcrumbs={[{href:"/admin",label:"Admin"},{href:"/admin/signatures",label:"Firmas"},{href:"/admin/signatures/gobernanza",label:"Estado y soporte"},{label:"Clasificaciones"}]} eyebrow="Firmas · Gobernanza" title="Clasificación de documentos" description="Administra tipos, alcance y evidencia. Solo los tipos aprobados y dentro del alcance pueden enviarse." actions={<Link data-variant="outline" className={design.button} href="/admin/signatures/gobernanza">Volver a estado y soporte</Link>} />
    <SignatureClassificationManager rows={rows.map((row) => ({...row, created_at: row.created_at.toISOString()}))} />
  </AdminPageShell>;
}
