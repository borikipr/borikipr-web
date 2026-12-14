import type { AnalyticsChartDatum, AnalyticsLineChartDatum } from "./chart-utils";

export function ChartValues({ data }: { data: (AnalyticsChartDatum | AnalyticsLineChartDatum)[] }) {
  return (
    <details className="mt-3 text-sm text-slate-700">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold text-[#11518b]">Ver valores del gráfico</summary>
      <dl className="divide-y divide-slate-200">
        {data.map((row, index) => (
          <div key={index} className="flex flex-wrap justify-between gap-2 py-2">
            <dt className="min-w-0 [overflow-wrap:anywhere]">{row.name}</dt>
            <dd className="font-semibold tabular-nums">
              {"value" in row ? row.value.toLocaleString("es-PR") : (
                <>Visitantes: {row.visitors?.toLocaleString("es-PR") ?? "Sin datos"} · Páginas vistas: {row.pageviews?.toLocaleString("es-PR") ?? "Sin datos"}</>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
