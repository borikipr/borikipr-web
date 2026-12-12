import { metricLabel } from "../availability";
import { ChartColumn } from "lucide-react";
import { AdminMetricCard, AdminMetricGroup, AdminSectionNav } from "@/components/admin/AdminDesign";
import design from "@/components/admin/AdminDesign.module.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AnalyticsBarChart } from "@/components/admin/analytics/AnalyticsBarChart";
import { AnalyticsChartCard } from "@/components/admin/analytics/AnalyticsChartCard";
import { AnalyticsDonutChart } from "@/components/admin/analytics/AnalyticsDonutChart";
import { AnalyticsHorizontalBarChart } from "@/components/admin/analytics/AnalyticsHorizontalBarChart";
import { AnalyticsRefreshControls } from "@/components/admin/analytics/AnalyticsRefreshControls";
import { PropertyPerformanceSection } from "@/components/admin/analytics/PropertyPerformanceSection";
import type { AnalyticsChartDatum } from "@/components/admin/analytics/chart-utils";
import { AdminPageHeader } from "@/components/admin/AdminPageShell";
import { getAdminSessionUser } from "@/lib/admin/auth";
import { formatPuertoRicoDateTimeShort } from "@/lib/puerto-rico-time";
import {
 getAdminAnalyticsProviderDashboard,
 parseAnalyticsRange,
} from "@/lib/admin/analytics/dashboard";
import { getPropertyPerformanceMetadata } from "@/lib/admin/analytics/property-metadata";
import {
 PROPERTY_PERFORMANCE_FIXTURE_METADATA,
 PROPERTY_PERFORMANCE_FIXTURE_RESULT,
} from "@/lib/admin/analytics/property-performance-fixture";
import { buildPropertyPerformanceDisplayRows } from "@/lib/admin/analytics/property-performance";
import { getGa4PropertyDigitalInterest } from "@/lib/admin/analytics/providers/ga4";
import type {
 AnalyticsDevice,
 AnalyticsEventSummary,
 AnalyticsFunnel,
 AnalyticsProviderDashboardData,
 AnalyticsRange,
 AnalyticsTopPage,
 AnalyticsTrafficSource,
} from "@/lib/admin/analytics/types";

type MetricCard = {
 label: string;
 value: string;
 description: string;
};


function rangeLabel(range: AnalyticsRange) {
 switch (range) {
  case "today":
   return "Hoy";
  case "7d":
   return "Últimos 7 días";
  case "30d":
   return "Últimos 30 días";
  case "90d":
   return "Últimos 90 días";
  default:
   return "Últimos 30 días";
 }
}

const rangeOptions: Array<{ value: AnalyticsRange; label: string }> = [
 { value: "today", label: "Hoy" },
 { value: "7d", label: "7 días" },
 { value: "30d", label: "30 días" },
 { value: "90d", label: "90 días" },
];

function AnalyticsRangeSelector({
 currentRange,
 fixture,
}: {
 currentRange: AnalyticsRange;
 fixture: boolean;
}) {
 return (
  <AdminSectionNav label="Rango de Analytics" variant="segmented">
   {rangeOptions.map((option) => {
    const params = new URLSearchParams({ range: option.value });
    if (fixture) params.set("propertyPerformanceFixture", "1");
    const active = currentRange === option.value;
    return (
     <Link
      key={option.value}
      href={`/admin/analytics/ga4?${params.toString()}`}
      aria-current={active ? "page" : undefined}
     >
      {option.label}
     </Link>
    );
   })}
  </AdminSectionNav>
 );
}

function formatUpdatedAt(date: Date) {
 return formatPuertoRicoDateTimeShort(date);
}


function pageRows(pages: AnalyticsTopPage[]): AnalyticsChartDatum[] {
 return pages.map((page) => ({
  name: page.path,
  value: page.pageviews,
  detail: page.title,
 }));
}

function sourceRows(sources: AnalyticsTrafficSource[]): AnalyticsChartDatum[] {
 return sources.map((source) => ({
  name: source.medium ? `${source.source} / ${source.medium}` : source.source,
  value: source.visitors,
 }));
}

function deviceRows(devices: AnalyticsDevice[]): AnalyticsChartDatum[] {
 return devices.map((device) => ({
  name: device.device,
  value: device.visitors,
 }));
}

function eventRows(events: AnalyticsEventSummary[]): AnalyticsChartDatum[] {
 return events.map((event) => ({
  name: event.name,
  value: event.count,
 }));
}

function formatRate(value: number) {
 return `${value.toFixed(1)}%`;
}

function conversionRate(from: number, to: number) {
 if (from <= 0) return 0;
 return (to / from) * 100;
}

function funnelStageLabel(label: string) {
 switch (label) {
  case "Website visits":
   return "Visitas al sitio";
  case "Property views":
   return "Visualizaciones de propiedades";
  case "Contact / intent actions":
   return "Acciones de contacto / intención";
  case "Successful form submissions":
   return "Formularios enviados correctamente";
  default:
   return label;
 }
}

function FunnelSection({ funnel }: { funnel: AnalyticsFunnel | null | undefined }) {
 const stages = funnel?.stages ?? [];
 const maxCount = Math.max(...stages.map((stage) => stage.count), 1);
 const firstStage = stages[0]?.count ?? 0;
 const lastStage = stages[stages.length - 1]?.count ?? 0;
 const overallRate = conversionRate(firstStage, lastStage);

 if (stages.length === 0) {
  return (
   <AnalyticsChartCard
    eyebrow="Embudo inmobiliario"
    title="No hay datos del embudo"
    description="GA4 no devolvió eventos de embudo para el rango seleccionado."
   >
    <p className="rounded-2xl border border-dashed border-[#d9d9d9] bg-[#fafafa] p-5 text-sm text-[#4d4d4d]">
     Cuando GA4 registre eventos como property_view o formularios enviados,
     aparecerán aquí.
    </p>
   </AnalyticsChartCard>
  );
 }

 return (
  <section className="surface-card p-5">
   <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
    <div>
     <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#765d17]">
      Embudo inmobiliario
     </p>
     <h2 className="mt-2 text-xl font-semibold text-[#000000]">
      Visitas a leads
     </h2>
     <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4d4d4d]">
      Embudo basado exclusivamente en eventos de Google Analytics 4. Los
      duplicados y errores se muestran como contexto, no como conversiones.
     </p>
    </div>
    <div className="rounded-2xl border border-[#e8e8e8] bg-[#fafafa] px-5 py-4">
     <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#765d17]">
      Conversión total
     </p>
     <p className="mt-1 text-2xl font-bold text-[#11518b]">
      {formatRate(overallRate)}
     </p>
     <p className="mt-1 text-xs text-[#4d4d4d]">
      Visitas al sitio a formularios enviados correctamente
     </p>
    </div>
   </div>

   <div className="grid gap-4 xl:grid-cols-4">
    {stages.map((stage, index) => {
     const previous = stages[index - 1]?.count;
     const stageRate =
      previous === undefined ? null : conversionRate(previous, stage.count);
     const width = Math.max((stage.count / maxCount) * 100, stage.count > 0 ? 8 : 0);

     return (
      <div
       key={stage.id}
       className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm"
      >
       <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#765d17]">
        Etapa {index + 1}
       </p>
       <h3 className="mt-2 text-base font-semibold text-[#000000]">
        {funnelStageLabel(stage.label)}
       </h3>
       <p className="mt-3 text-3xl font-bold text-[#11518b]">
        {stage.count.toLocaleString("es-PR")}
       </p>
       <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e8e8e8]">
        <div
         className="h-full rounded-full bg-[#11518b]"
         style={{ width: `${width}%` }}
        />
       </div>
       <p className="mt-3 text-xs leading-relaxed text-[#4d4d4d]">
        {stageRate === null
         ? "Punto de entrada del embudo."
         : `${formatRate(stageRate)} desde la etapa anterior.`}
       </p>
       <p className="mt-2 text-[11px] leading-relaxed text-[#6b7280]">
        {stage.eventNames.join(", ")}
       </p>
      </div>
     );
    })}
   </div>

   <div className="mt-4 grid gap-4 md:grid-cols-2">
    <div className="rounded-2xl border border-[#e8e8e8] bg-[#fafafa] p-4">
     <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#765d17]">
      Duplicados / Sin conversión
     </p>
     <p className="mt-2 text-2xl font-bold text-[#000000]">
      {(funnel?.duplicateCount ?? 0).toLocaleString("es-PR")}
     </p>
     <p className="mt-1 text-sm text-[#4d4d4d]">
      priority_registration_duplicate, no se cuenta como una conversión nueva.
     </p>
    </div>
    <div className="rounded-2xl border border-[#e8e8e8] bg-[#fafafa] p-4">
     <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#765d17]">
      Errores de envío
     </p>
     <p className="mt-2 text-2xl font-bold text-[#000000]">
      {(funnel?.errorCount ?? 0).toLocaleString("es-PR")}
     </p>
     <p className="mt-1 text-sm text-[#4d4d4d]">
      priority_registration_submit_error, no se cuenta como conversión.
     </p>
    </div>
   </div>
  </section>
 );
}

function realtimeRows(
 ga4Data: AnalyticsProviderDashboardData | undefined
): AnalyticsChartDatum[] {
 return (
  ga4Data?.realtime?.activePages.map((page) => ({
   name: page.path,
   value: page.users,
  })) ?? []
 );
}

function realtimeEventRows(
 ga4Data: AnalyticsProviderDashboardData | undefined
): AnalyticsChartDatum[] {
 return (
  ga4Data?.realtime?.recentEvents?.map((event) => ({
   name: event.name,
   value: event.count,
  })) ?? []
 );
}

export default async function AdminGa4AnalyticsPage({
 searchParams,
}: {
 searchParams: Promise<{ range?: string; propertyPerformanceFixture?: string }>;
}) {
 const user = await getAdminSessionUser();

 if (!user) {
  redirect("/admin/login");
 }

 const params = await searchParams;
 const currentRange = parseAnalyticsRange(params.range);
 const useFixture =
  process.env.NODE_ENV === "development" &&
  params.propertyPerformanceFixture === "1";
 const lastUpdated = formatUpdatedAt(new Date());
 const [ga4Data, propertyPerformance, propertyMetadata] = await Promise.all([
  getAdminAnalyticsProviderDashboard("ga4", currentRange),
  useFixture
   ? Promise.resolve({ ...PROPERTY_PERFORMANCE_FIXTURE_RESULT, range: currentRange })
   : getGa4PropertyDigitalInterest(currentRange),
  useFixture
   ? Promise.resolve(PROPERTY_PERFORMANCE_FIXTURE_METADATA)
   : getPropertyPerformanceMetadata(),
 ]);
 const propertyRows = buildPropertyPerformanceDisplayRows(
  propertyPerformance.rows,
  propertyMetadata
 );
 const formatNumber = (value: number | undefined) => metricLabel(value, ga4Data?.status.status);
 const conversions = ga4Data?.overview?.conversions;

 const overviewMetrics: MetricCard[] = [
  {
   label: "Visitantes",
   value: formatNumber(ga4Data?.overview?.visitors),
   description: "Usuarios totales reportados por GA4.",
  },
  {
   label: "Páginas vistas",
   value: formatNumber(ga4Data?.overview?.pageviews),
   description: "Páginas vistas públicas reportadas por GA4.",
  },
  {
   label: "Sesiones",
   value: formatNumber(ga4Data?.overview?.sessions),
   description: "Sesiones públicas reportadas por GA4.",
  },
  {
   label: "Eventos",
   value: formatNumber(ga4Data?.overview?.events),
   description: "Eventos totales reportados por GA4.",
  },
  {
   label: "Eventos clave",
   value: formatNumber(conversions),
   description:
    conversions !== 0
     ? "Conversiones marcadas como Eventos clave en GA4."
     : "No hay eventos marcados como Eventos clave en Google Analytics 4.",
  },
  {
   label: "Usuarios activos",
   value: formatNumber(ga4Data?.realtime?.activeUsers),
   description: "Actividad en tiempo real desde GA4.",
  },
 ];

  return (
   <main className="px-4 py-8 md:px-6">
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
     <AdminPageHeader
      eyebrow="Google Analytics 4"
      title="Tráfico y conversiones"
      description="Detalle de visitantes, páginas, fuentes, dispositivos, eventos, Eventos clave y actividad en tiempo real desde GA4."
      breadcrumbs={[
        { href: "/admin", label: "Admin" },
        { href: "/admin/analytics", label: "Analytics" },
        { label: "Google Analytics 4" },
       ]}
      actions={<Link href="/admin/analytics" className={design.button} data-variant="outline">Volver a Analytics</Link>}
     >
      <p className="mt-3 text-sm font-semibold text-[#11518b]">Rango actual: {rangeLabel(currentRange)}</p>
     </AdminPageHeader>

    <AnalyticsRangeSelector currentRange={currentRange} fixture={useFixture} />

    <AnalyticsRefreshControls
     lastUpdated={lastUpdated}
     mode="live"
     note="GA4 live mode refreshes only this provider page and never faster than every 30 segundos."
    />

    <AdminMetricGroup label="Indicadores del informe">
     {overviewMetrics.map((metric) => (
      <AdminMetricCard key={metric.label} label={metric.label} value={metric.value} detail={metric.description} icon={<ChartColumn />} />
     ))}
    </AdminMetricGroup>

    <FunnelSection funnel={ga4Data?.funnel} />

    <PropertyPerformanceSection
     result={propertyPerformance}
     rows={propertyRows}
    />

    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
     <AnalyticsChartCard
      eyebrow="Tiempo real"
      title="Usuarios activos"
      description="Páginas o pantallas activas reportadas por GA4 en tiempo real."
     >
      <AnalyticsHorizontalBarChart
       data={realtimeRows(ga4Data)}
       emptyMessage="No disponible desde API de tiempo real de GA4"
       height={220}
      />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Páginas principales"
      title="Páginas principales"
      description="Rutas públicas con más páginas vistas según GA4."
     >
      <AnalyticsHorizontalBarChart data={pageRows(ga4Data?.topPages ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Fuentes de tráfico"
      title="Fuentes de tráfico"
      description="Origen y medio de las visitas reportadas por GA4."
     >
      <AnalyticsBarChart data={sourceRows(ga4Data?.trafficSources ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Dispositivos"
      title="Dispositivos"
      description="Distribución por mobile, desktop y tablet."
     >
      <AnalyticsDonutChart data={deviceRows(ga4Data?.devices ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Eventos principales"
      title="Eventos principales"
      description="Eventos con mayor volumen en GA4."
     >
      <AnalyticsHorizontalBarChart data={eventRows(ga4Data?.events ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Eventos en tiempo real"
      title="Eventos en tiempo real"
      description="Eventos recientes disponibles desde GA4 en tiempo real."
     >
      <AnalyticsHorizontalBarChart
       data={realtimeEventRows(ga4Data)}
       emptyMessage="No disponible desde API de tiempo real de GA4"
       height={220}
      />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Conversions"
      title="Eventos clave"
      description="Conversiones configuradas como Eventos clave en Google Analytics 4."
     >
      <AnalyticsBarChart
       data={
        conversions !== undefined && conversions > 0
         ? [{ name: "Total Eventos clave", value: conversions }]
         : []
       }
       emptyMessage={conversions === undefined ? formatNumber(undefined) : "No hay eventos marcados como Eventos clave en Google Analytics 4."}
       height={220}
      />
     </AnalyticsChartCard>
    </div>
   </div>
  </main>
 );
}
