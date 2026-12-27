import AdminAlert from "@/components/admin/AdminAlert";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export default function AdminContentLoading() {
  return <AdminPageShell><AdminAlert tone="info" announce="polite">Cargando…</AdminAlert></AdminPageShell>;
}
