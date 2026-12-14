import AdminAlert from "@/components/admin/AdminAlert";
import { AdminDesignScope } from "@/components/admin/AdminDesign";
import { redirect } from "next/navigation";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import { getAdminAccessContext } from "@/lib/admin/access-context";
import { systemRoleLabels } from "@/lib/admin/access-types";
import ProfileForms from "./ProfileForms";

export default async function AdminProfilePage({ searchParams }: { searchParams: Promise<{ passwordReset?: string }> }) {
  const access = await getAdminAccessContext();
  if (!access) redirect("/admin/login");
  const admin = access.user;
  const { passwordReset } = await searchParams;
  return (
    <AdminDesignScope><AdminPageShell>
      <div className="space-y-6">
        <AdminPageHeader breadcrumbs={[{ href: "/admin", label: "Admin" }, { label: "Mi perfil" }]} eyebrow="Cuenta" title="Mi perfil" description="Tu identidad profesional, cuenta y seguridad en Borikí." />
        {passwordReset === "1" && <AdminAlert tone="positive" announce="polite">Tu contraseña se restableció correctamente.</AdminAlert>}
        {!admin.email && <AdminAlert tone="warning" announce="polite">Añade un email para habilitar la recuperación segura de contraseña.</AdminAlert>}
        <ProfileForms displayName={admin.displayName} professionalTitle={admin.professionalTitle || ""} professionalRoles={admin.professionalRoles} professionalLicenseNumber={admin.professionalLicenseNumber || ""} profileImageUrl={admin.profileImageUrl || ""} email={admin.email || ""} username={admin.username} roleLabel={systemRoleLabels[access.systemRole]} professionalEmail={admin.professionalEmail || ""} professionalPhone={admin.professionalPhoneE164 || ""} whatsappEnabled={admin.professionalPhoneWhatsappEnabled} professionalBio={admin.professionalBio || ""} publicProfileEnabled={admin.publicProfileEnabled} publicProfileApprovalState={admin.publicProfileApprovalState} />
      </div>
    </AdminPageShell></AdminDesignScope>
  );
}
