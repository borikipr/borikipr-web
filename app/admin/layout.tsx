import { ReactNode } from "react";
import AdminFooter from "@/components/admin/AdminFooter";
import AdminShell from "@/components/admin/AdminShell";
import { getAdminAccessContext } from "@/lib/admin/access-context";
import { logoutAdmin } from "./actions";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const access = await getAdminAccessContext();
  const user = access?.user;
  const isLoggedIn = Boolean(access);

  return (
    <div className="admin-app flex min-h-screen flex-col bg-[#f8f8f8]">
      {isLoggedIn && (
        <a
          className="sr-only fixed left-4 top-4 z-[60] rounded-lg bg-white px-4 py-3 text-sm font-semibold text-[#0d1b2a] shadow-lg outline-none focus:not-sr-only focus:ring-2 focus:ring-[#d4af37]"
          href="#admin-content"
        >
          Saltar al contenido principal
        </a>
      )}
      {isLoggedIn ? (
        <AdminShell
          displayName={user?.displayName ?? "Admin"}
          showTeam={access?.isSuperAdmin ?? false}
          allowedModules={access?.isAdminBaseline ? ["properties", "leads", "signatures", "testimonials", "analytics"] : [...(access?.moduleAccess.keys() ?? [])]}
          logoutAction={logoutAdmin}
          footer={<AdminFooter />}
        >
          {children}
        </AdminShell>
      ) : (
        <>
          <div className="min-w-0 flex-1 outline-none" id="admin-content" tabIndex={-1}>{children}</div>
          <AdminFooter />
        </>
      )}
    </div>
  );
}
