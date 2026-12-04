import { notFound } from "next/navigation";
import { Building2, FileSignature, UsersRound } from "lucide-react";
import AdminFooter from "@/components/admin/AdminFooter";
import AdminShell from "@/components/admin/AdminShell";
import { logoutAdmin } from "@/app/admin/actions";
import type { ModuleKey } from "@/lib/admin/access-types";

const allModules: ModuleKey[] = ["properties", "leads", "signatures", "testimonials", "analytics"];

export default async function AdminShellPreview({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; access?: string; name?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const { view = "dashboard", access = "all", name } = await searchParams;
  const allowedModules: ModuleKey[] = access === "limited" ? ["properties", "leads"] : allModules;

  return (
    <div className="admin-app flex min-h-screen flex-col" data-admin-shell-preview>
      <AdminShell
        displayName={name === "long" ? "Alejandra María Santiago de la Cruz Hernández" : "Administración de prueba"}
        showTeam={access === "all"}
        allowedModules={allowedModules}
        logoutAction={logoutAdmin}
        footer={<AdminFooter />}
      >
        <main className="px-1 py-1 sm:px-2 sm:py-2 md:px-3" data-shell-preview-content>
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.11em] text-amber-900">
            Fixture local del shell · contenido sintético · no representa pantallas reales ni datos de producción
          </div>
          <section className="admin-page-header surface-card px-5 py-5 md:px-6 md:py-6">
            <p className="eyebrow">Validación del shell administrativo</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">
              {view === "properties" ? "Inventario de propiedades" : view === "leads" ? "Lead 360" : "Dashboard"}
            </h1>
            <p className="body-base mt-2 text-sm">Contenido sintético para comprobar navegación, dimensiones y lectura del espacio de trabajo.</p>
          </section>

          {view === "properties" ? (
            <section className="surface-card mt-5 overflow-hidden" aria-label="Tabla sintética de propiedades">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="p-4">Referencia</th><th className="p-4">Tipo</th><th className="p-4">Estado</th><th className="p-4">Ubicación sintética</th><th className="p-4">Acción</th></tr></thead>
                  <tbody>{["Casa fixture A", "Apartamento fixture B", "Terreno fixture C", "Comercial fixture D", "Condominio fixture E"].map((item, index) => (
                    <tr key={item} className="border-b border-slate-100 last:border-0"><td className="p-4 font-semibold text-slate-800">{item}</td><td className="p-4">{["Casa", "Apartamento", "Terreno", "Comercial", "Condominio"][index]}</td><td className="p-4">Fixture local</td><td className="p-4">Ubicación no real</td><td className="p-4 text-[#11518b]">Vista previa</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          ) : view === "leads" ? (
            <section className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
              <article className="surface-card min-w-0 overflow-hidden p-5">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800"><UsersRound size={18} aria-hidden="true" />Columna de casos sintéticos</div>
                <div className="grid gap-3 sm:grid-cols-2">{["Caso sintético 01", "Contacto de prueba 02", "Grupo de fixture 03", "Seguimiento local 04"].map((item) => <div key={item} className="rounded-xl border border-slate-200 bg-white p-4"><p className="font-semibold text-slate-800">{item}</p><p className="mt-2 text-xs text-slate-500">Información de muestra para validación visual.</p></div>)}</div>
              </article>
              <article className="surface-card p-5"><div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800"><FileSignature size={18} aria-hidden="true" />Panel secundario sintético</div><p className="text-sm leading-relaxed text-slate-600">Este panel comprueba cómo convive el shell con contenido denso. No consulta Leads 360 ni datos reales.</p></article>
            </section>
          ) : (
            <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[{ label: "Inventario", icon: Building2 }, { label: "Seguimiento", icon: UsersRound }, { label: "Documentos", icon: FileSignature }].map(({ label, icon: Icon }) => <article key={label} className="surface-card flex min-h-32 items-start gap-4 p-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#11518b]/[0.07] text-[#11518b]"><Icon size={19} aria-hidden="true" /></span><div><h2 className="font-semibold text-slate-900">{label}</h2><p className="mt-1 text-sm text-slate-500">Área de ejemplo sintética</p></div></article>)}
            </section>
          )}
        </main>
      </AdminShell>
    </div>
  );
}
