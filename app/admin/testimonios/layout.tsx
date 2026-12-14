import type { ReactNode } from "react";
import { requireModulePageAccess } from "@/lib/admin/page-access";
import { AdminDesignScope } from "@/components/admin/AdminDesign";

export default async function TestimonialsLayout({ children }: { children: ReactNode }) {
  await requireModulePageAccess("testimonials");
  return <AdminDesignScope>{children}</AdminDesignScope>;
}
