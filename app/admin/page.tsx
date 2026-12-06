import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  FileSignature,
  Globe2,
  Handshake,
  KeyRound,
  LogOut,
  MessageSquareQuote,
  Plus,
  Star,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { AdminButton, AdminDesignScope, AdminMetricCard } from "@/components/admin/AdminDesign";
import design from "@/components/admin/AdminDesign.module.css";
import { AdminPageHeader, AdminPageShell } from "@/components/admin/AdminPageShell";
import TranslationUsageStatusPanel from "@/components/admin/TranslationUsageStatus";
import { getAdminAccessContext } from "@/lib/admin/access-context";
import { getAdminDashboardStats } from "@/lib/admin/queries";
import { sql } from "@/lib/db";
import { createPostgresTranslationDatabase } from "@/lib/i18n/translations/repository";
import { getTranslationUsageStatus } from "@/lib/i18n/translations/usage-budget";
import { logoutAdmin } from "./actions";
import styles from "./Dashboard.module.css";

type Metric = { description: string; icon: LucideIcon; label: string; value: number };
type DashboardTool = { description: string; href: string; icon: LucideIcon; label: string };

function ToolLink({ description, href, icon: Icon, label }: DashboardTool) {
  return (
    <Link href={href} className="dashboard-tool-link">
      <span className="dashboard-tool-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-950">{label}</span>
        <span className="mt-0.5 block text-sm leading-snug text-slate-500">{description}</span>
      </span>
      <ArrowUpRight className="shrink-0 text-slate-400" size={17} aria-hidden="true" />
    </Link>
  );
}

export default async function AdminPage() {
  const access = await getAdminAccessContext();
  if (!access) redirect("/admin/login");
  const user = access.user;
  const canAccess = (module: "properties" | "leads" | "signatures" | "testimonials" | "analytics") => access.isAdminBaseline || access.moduleAccess.has(module);
  const canManage = (module: "properties" | "leads" | "signatures" | "testimonials" | "analytics") => access.isAdminBaseline || access.moduleAccess.get(module) === "manage";

  const [stats, translationUsage] = await Promise.all([
    canAccess("properties") ? getAdminDashboardStats() : Promise.resolve(null),
    access.isAdminBaseline ? getTranslationUsageStatus(createPostgresTranslationDatabase(sql)).catch(() => null) : Promise.resolve(null),
  ]);

  const metrics: Metric[] = [
    ...(stats ? [
      { label: "Total", value: stats.total, description: "Propiedades registradas", icon: Building2 },
      { label: "Disponibles", value: stats.disponibles, description: "Listas para promoción", icon: CheckCircle2 },
      { label: "Bajo contrato", value: stats.bajoContrato, description: "En proceso de cierre", icon: Handshake },
      { label: "Cerradas", value: stats.cerradas, description: "Vendidas o alquiladas", icon: KeyRound },
      { label: "Destacadas", value: stats.destacadas, description: "Con prioridad visual", icon: Star },
    ] : []),
  ];
  const tools: Array<DashboardTool & { module?: "properties" | "leads" | "signatures" | "testimonials" | "analytics" }> = [
    { label: "Propiedades", description: "Inventario y publicación", href: "/admin/propiedades", icon: Building2, module: "properties" },
    { label: "Firmas", description: "Documentos y solicitudes", href: "/admin/signatures", icon: FileSignature, module: "signatures" },
    { label: "Leads", description: "Contactos y seguimiento", href: "/admin/leads", icon: UsersRound, module: "leads" },
    { label: "Testimonios", description: "Experiencias de clientes", href: "/admin/testimonios", icon: MessageSquareQuote, module: "testimonials" },
    { label: "Analytics", description: "Tráfico y comportamiento", href: "/admin/analytics", icon: BarChart3, module: "analytics" },
    { label: "Mi perfil", description: "Identidad y datos profesionales", href: "/admin/profile", icon: UserRound },
    ...(access.isSuperAdmin
      ? [{ label: "Equipo", description: "Cuentas y acceso interno", href: "/admin/equipo", icon: UsersRound }]
      : []),
    { label: "Sitio web", description: "Revisar experiencia pública", href: "/", icon: Globe2 },
  ];

  return (
    <AdminDesignScope>
      <AdminPageShell>
        <div className={styles.page}>
          <AdminPageHeader
            eyebrow="Resumen operativo"
            title={`Bienvenido, ${user.displayName}`}
            description="Revisa el estado del negocio y entra directamente a las herramientas de trabajo."
            actions={<>
              {canManage("properties") && <Link href="/admin/propiedades/nueva" className={design.button} data-variant="primary"><Plus size={17} aria-hidden="true" />Nueva propiedad</Link>}
              <form action={logoutAdmin}><AdminButton type="submit" variant="outline" icon={<LogOut size={16} />}>Cerrar sesión</AdminButton></form>
            </>}
          />

          {stats && <section className="dashboard-metrics-panel surface-card" aria-labelledby="dashboard-inventory-title">
            <div className="dashboard-section-heading">
              <div><p className="eyebrow">Estado del negocio</p><h2 id="dashboard-inventory-title" className="mt-1 text-lg font-semibold tracking-[-0.02em] text-slate-950">Inventario de propiedades</h2></div>
              <Link href="/admin/propiedades" className="dashboard-section-link">Ver inventario <ArrowUpRight size={15} aria-hidden="true" /></Link>
            </div>
            <div className={styles.metrics}>{metrics.map(({ label, value, description, icon: Icon }) => (
              <AdminMetricCard key={label} label={label} value={value} detail={description} icon={<Icon size={18} />} />
            ))}</div>
          </section>}

          <div className={translationUsage ? "dashboard-workspace-grid" : undefined}>
            <section className="surface-card overflow-hidden" aria-labelledby="dashboard-tools-title">
              <div className="dashboard-section-heading"><div><p className="eyebrow">Navegación directa</p><h2 id="dashboard-tools-title" className="mt-1 text-lg font-semibold tracking-[-0.02em] text-slate-950">Accesos rápidos</h2></div></div>
              {tools.some((tool) => !tool.module || canAccess(tool.module)) ? <div className="dashboard-tools-grid">{tools.filter((tool) => !tool.module || canAccess(tool.module)).map((tool) => <ToolLink key={tool.label} {...tool} />)}</div> : <p className="px-5 pb-5 text-sm text-slate-600">No tienes módulos asignados todavía. Tu perfil sigue disponible.</p>}
            </section>
            {translationUsage ? <TranslationUsageStatusPanel status={translationUsage} workerEnabled={process.env.TRANSLATION_WORKER_ENABLED === "true"} provider={process.env.TRANSLATION_PROVIDER?.trim() || null} /> : null}
          </div>

        </div>
      </AdminPageShell>
    </AdminDesignScope>
  );
}
