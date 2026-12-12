import type { ProviderConnectionStatus } from "@/lib/admin/analytics/types";

export function metricLabel(value: number | undefined, status?: ProviderConnectionStatus) {
  // A provider can fail one report while returning valid values for others.
  if (typeof value === "number") return value.toLocaleString("es-PR");
  switch (status) {
    case "connected": return "Sin datos";
    case "not_configured":
    case "missing_credentials": return "Sin configurar";
    case "api_error":
    case "timeout":
    case "unknown_error": return "Error de consulta";
    default: return "No disponible";
  }
}

// Provider adapters also return [] on failure. Never count this fallback as a measured zero.
export function reportCount(rows: readonly unknown[], status: ProviderConnectionStatus) {
  return rows.length || status === "connected" ? rows.length : undefined;
}
