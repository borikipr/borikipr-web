import AdminAlert from "@/components/admin/AdminAlert";
import { AdminPageShell } from "@/components/admin/AdminPageShell";

export default function PropertyLoading() {
  return <AdminPageShell><AdminAlert tone="info" announce="polite">Cargando propiedades…</AdminAlert></AdminPageShell>;
}
