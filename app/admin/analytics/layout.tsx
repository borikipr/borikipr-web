import type { ReactNode } from "react";
import { requireModulePageAccess } from "@/lib/admin/page-access";
import { AdminDesignScope } from "@/components/admin/AdminDesign";

export default async function AnalyticsLayout({ children }: { children: ReactNode }) {
  await requireModulePageAccess("analytics");
  return <AdminDesignScope>{children}</AdminDesignScope>;
}
