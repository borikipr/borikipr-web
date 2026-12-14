import { metricLabel, reportCount } from "../availability";
import { ChartColumn } from "lucide-react";
import { AdminMetricCard, AdminMetricGroup } from "@/components/admin/AdminDesign";
import design from "@/components/admin/AdminDesign.module.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AnalyticsBarChart } from "@/components/admin/analytics/AnalyticsBarChart";
import { AnalyticsChartCard } from "@/components/admin/analytics/AnalyticsChartCard";
import { AnalyticsDonutChart } from "@/components/admin/analytics/AnalyticsDonutChart";
import { AnalyticsHorizontalBarChart } from "@/components/admin/analytics/AnalyticsHorizontalBarChart";
import { AnalyticsRefreshControls } from "@/components/admin/analytics/AnalyticsRefreshControls";
import type { AnalyticsChartDatum } from "@/components/admin/analytics/chart-utils";
import { AdminPageHeader } from "@/components/admin/AdminPageShell";
import { getAdminSessionUser } from "@/lib/admin/auth";
import { formatPuertoRicoDateTimeShort } from "@/lib/puerto-rico-time";
import {
 getAdminAnalyticsProviderDashboard,
 parseAnalyticsRange,
} from "@/lib/admin/analytics/dashboard";
import type {
 AnalyticsDevice,
 AnalyticsEventSummary,
 AnalyticsRange,
 AnalyticsTopPage,
 AnalyticsTrafficSource,
} from "@/lib/admin/analytics/types";

type MetricCard = {
 label: string;
 value: string;
 description: string;
};

const behaviorLabels: Record<string, string> = {
 rage_clicks: "Rage clicks",
 dead_clicks: "Dead clicks",
 quick_backs: "Quick backs",
 excessive_scrolling: "Excessive scrolling",
 script_errors: "Script errors",
 error_clicks: "Error clicks",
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

function formatUpdatedAt(date: Date) {
 return formatPuertoRicoDateTimeShort(date);
}


function pageRows(pages: AnalyticsTopPage[]): AnalyticsChartDatum[] {
 return pages.map((page) => ({
  name: page.path,
  value: page.pageviews,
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

function behaviorValue(events: AnalyticsEventSummary[], name: string) {
 return events.find((event) => event.name === name)?.count;
}

function behaviorRows(events: AnalyticsEventSummary[]): AnalyticsChartDatum[] {
 return Object.entries(behaviorLabels).flatMap(([key, name]) => {
  const value = behaviorValue(events, key);
  return value === undefined ? [] : [{ name, value }];
 });
}

export default async function AdminClarityAnalyticsPage({
 searchParams,
}: {
 searchParams: Promise<{ range?: string }>;
}) {
 const user = await getAdminSessionUser();

 if (!user) {
  redirect("/admin/login");
 }

 const params = await searchParams;
 const currentRange = parseAnalyticsRange(params.range);
 const lastUpdated = formatUpdatedAt(new Date());
 const clarityData = await getAdminAnalyticsProviderDashboard(
  "clarity",
  currentRange
 );
 const formatNumber = (value: number | undefined) => metricLabel(value, clarityData?.status.status);
 const behaviorEvents = clarityData?.events ?? [];

 const overviewMetrics: MetricCard[] = [
  {
   label: "Páginas populares",
   value: formatNumber(reportCount(clarityData.topPages, clarityData.status.status)),
   description: "URLs públicas con actividad agregada en Clarity.",
  },
  {
   label: "Dispositivos",
   value: formatNumber(reportCount(clarityData.devices, clarityData.status.status)),
   description: "Categorías de dispositivo disponibles.",
  },
  {
   label: "Fuentes",
   value: formatNumber(reportCount(clarityData.trafficSources, clarityData.status.status)),
   description: "Fuentes y medios disponibles desde Clarity.",
  },
  {
   label: "Rage clicks",
   value: formatNumber(behaviorValue(behaviorEvents, "rage_clicks")),
   description: "Clics repetidos que pueden indicar frustración.",
  },
  {
   label: "Dead clicks",
   value: formatNumber(behaviorValue(behaviorEvents, "dead_clicks")),
   description: "Clics en elementos que no responden.",
  },
  {
   label: "Script errors",
   value: formatNumber(behaviorValue(behaviorEvents, "script_errors")),
   description: "Errores de JavaScript detectados por Clarity.",
  },
  {
   label: "Scroll depth",
   value: formatNumber(behaviorValue(behaviorEvents, "scroll_depth")),
   description: "Métrica agregada disponible desde Clarity.",
  },
  {
   label: "Engagement time",
   value: formatNumber(behaviorValue(behaviorEvents, "engagement_time")),
   description: "Tiempo de interacción agregado desde Clarity.",
  },
 ];

  return (
   <main className="px-4 py-8 md:px-6">
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
     <AdminPageHeader
      eyebrow="Microsoft Clarity"
      title="Comportamiento del usuario"
      description="Detalle de páginas populares, dispositivos, fuentes y señales de comportamiento agregadas desde Microsoft Clarity."
      breadcrumbs={[
        { href: "/admin", label: "Admin" },
        { href: "/admin/analytics", label: "Analytics" },
        { label: "Microsoft Clarity" },
       ]}
      actions={<Link href="/admin/analytics" className={design.button} data-variant="outline">Volver a Analytics</Link>}
     >
      <p className="mt-3 text-sm font-semibold text-[#11518b]">Rango actual: {rangeLabel(currentRange)} · Clarity API consulta los Últimos 3 días disponibles</p>
     </AdminPageHeader>

    <AnalyticsRefreshControls
     lastUpdated={lastUpdated}
     mode="disabled"
     note="Clarity insights se actualiza aproximadamente cada 12 horas para proteger el límite de la API."
    />

    <AdminMetricGroup label="Indicadores del informe">
     {overviewMetrics.map((metric) => (
      <AdminMetricCard key={metric.label} label={metric.label} value={metric.value} detail={metric.description} icon={<ChartColumn />} />
     ))}
    </AdminMetricGroup>

    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
     <AnalyticsChartCard
      eyebrow="Páginas populares"
      title="Páginas y URLs"
      description="Páginas públicas con actividad agregada por Clarity."
     >
      <AnalyticsHorizontalBarChart data={pageRows(clarityData?.topPages ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Señales de comportamiento"
      title="Señales de comportamiento"
      description="Rage clicks, dead clicks, quick backs, scroll y errores agregados."
     >
      <AnalyticsHorizontalBarChart
       data={behaviorRows(behaviorEvents)}
       emptyMessage="No hay señales de comportamiento disponibles para el rango seleccionado."
      />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Dispositivos"
      title="Dispositivos"
      description="Categorías de dispositivo reportadas por Clarity."
     >
      <AnalyticsDonutChart data={deviceRows(clarityData?.devices ?? [])} />
     </AnalyticsChartCard>

     <AnalyticsChartCard
      eyebrow="Fuentes de tráfico"
      title="Fuentes de tráfico"
      description="Fuentes y medios agregados disponibles desde Clarity."
     >
      <AnalyticsBarChart data={sourceRows(clarityData?.trafficSources ?? [])} />
     </AnalyticsChartCard>
    </div>
   </div>
  </main>
 );
}
