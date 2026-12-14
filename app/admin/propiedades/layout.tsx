import type { ReactNode } from "react";
import { AdminDesignScope } from "@/components/admin/AdminDesign";
import { requireModulePageAccess } from "@/lib/admin/page-access";
import styles from "./PropertyWorkspace.module.css";

export default async function PropertiesLayout({ children }: { children: ReactNode }) {
  await requireModulePageAccess("properties");
  return <AdminDesignScope><div className={styles.module}>{children}</div></AdminDesignScope>;
}
