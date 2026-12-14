import { AdminDesignScope } from "@/components/admin/AdminDesign";
import design from "@/components/admin/AdminDesign.module.css";
import directory from "./Directory.module.css";
import Link from "next/link";
import { UserPlus, UsersRound } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import TeamMemberAvatar from "@/components/admin/TeamMemberAvatar";
import { AccountLifecycleBadge, ProfessionalIdentity, SystemRoleBadge, TeamIdentityEmail } from "@/components/admin/TeamMemberMeta";
import { AdminAccessError, requireSuperAdmin } from "@/lib/admin/access-context";
import { listTeamDirectoryMembers } from "@/lib/admin/team-directory";

async function requireTeamDirectoryAccess() {
  try {
    return await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AdminAccessError && error.code === "unauthenticated") redirect("/admin/login");
    redirect("/admin");
  }
}

export default async function TeamDirectoryPage() {
  await requireTeamDirectoryAccess();
  const members = await listTeamDirectoryMembers();

  return (
    <AdminDesignScope><AdminPageShell>
      <AdminPageHeader breadcrumbs={[{ href: "/admin", label: "Admin" }, { label: "Equipo" }]} eyebrow="Administración interna" title="Equipo" description="Consulta las cuentas internas, su identidad profesional y su estado de acceso." actions={<Link href="/admin/equipo/nuevo" className={design.button}><UserPlus aria-hidden="true" size={17} />Añadir miembro</Link>} />
      {members.length ? (
        <section aria-labelledby="team-directory-heading" className="surface-card">
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 md:px-6"><UsersRound aria-hidden="true" size={20} className="text-[#11518b]" /><div><h2 id="team-directory-heading" className="text-base font-bold text-slate-900">Directorio interno</h2><p className="mt-0.5 text-sm text-slate-600">{members.length} {members.length === 1 ? "cuenta registrada" : "cuentas registradas"}</p></div></div>
          <ul className={directory.list} aria-label="Miembros del equipo">
            {members.map((member) => (
              <li key={member.id}>
                <Link href={`/admin/equipo/${member.id}`} prefetch={false} className={directory.row}>
                  <div className={directory.identity}>
                    <TeamMemberAvatar imageUrl={member.profileImageUrl} name={member.displayName} />
                    <div className="min-w-0">
                      <h3 className="mb-1 text-base font-bold leading-snug">{member.displayName}</h3>
                      <TeamIdentityEmail member={member} />
                    </div>
                  </div>
                  <div className={directory.profession}>
                    <ProfessionalIdentity member={member} compact />
                  </div>
                  <div className={directory.account}>
                    <SystemRoleBadge role={member.systemRole} />
                    <AccountLifecycleBadge state={member.accountState} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="surface-card px-5 py-10 text-center md:px-6"><UsersRound aria-hidden="true" size={30} className="mx-auto text-[#11518b]" /><h2 className="mt-3 text-lg font-bold text-slate-900">Todavía no hay miembros en el equipo.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Las cuentas internas aparecerán aquí cuando estén disponibles.</p></section>
      )}
    </AdminPageShell></AdminDesignScope>
  );
}
