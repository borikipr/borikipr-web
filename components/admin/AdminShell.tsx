import type { ReactNode } from "react";
import type { ModuleKey } from "@/lib/admin/access-types";
import AdminNav from "./AdminNav";
import styles from "./AdminShell.module.css";

export default function AdminShell({
  children,
  displayName,
  footer,
  logoutAction,
  showTeam,
  allowedModules,
}: {
  children: ReactNode;
  displayName: string;
  footer: ReactNode;
  logoutAction: () => Promise<void>;
  showTeam: boolean;
  allowedModules: ModuleKey[];
}) {
  return (
    <div className={styles.shell} data-admin-shell>
      <AdminNav displayName={displayName} logoutAction={logoutAction} showTeam={showTeam} allowedModules={allowedModules} />
      <div id="admin-content" tabIndex={-1} className={styles.content}>{children}</div>
      {footer}
    </div>
  );
}
