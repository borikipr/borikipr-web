import type { ReactNode } from "react";
import { AdminDesignScope } from "@/components/admin/AdminDesign";
import { requireModulePageAccess } from "@/lib/admin/page-access";
import styles from "./LeadWorkspace.module.css";

export default async function LeadsLayout({ children }: { children: ReactNode }) {
  await requireModulePageAccess("leads");
  return <AdminDesignScope><div className={styles.workspace}>{children}</div></AdminDesignScope>;
}
