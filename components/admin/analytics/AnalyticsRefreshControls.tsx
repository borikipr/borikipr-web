"use client";

import design from "@/components/admin/AdminDesign.module.css";
import { AdminButton } from "@/components/admin/AdminDesign";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { AnalyticsLastUpdated } from "./AnalyticsLastUpdated";

type RefreshInterval = "off" | "30" | "60" | "120";

const intervalLabels: Record<RefreshInterval, string> = {
 off: "Apagado",
 "30": "30s",
 "60": "60s",
 "120": "2m",
};

function intervalMs(value: RefreshInterval) {
 if (value === "off") return null;
 return Number(value) * 1000;
}

export function AnalyticsRefreshControls({
 lastUpdated,
 mode = "manual",
 note,
}: {
 lastUpdated: string;
 mode?: "manual" | "live" | "disabled";
 note?: string;
}) {
 const router = useRouter();
 const [isPending, startTransition] = useTransition();
 const [interval, setIntervalValue] = useState<RefreshInterval>("off");
 const [error, setError] = useState<string | null>(null);

 const refreshNow = useCallback(() => {
  setError(null);

  try {
   startTransition(() => {
    router.refresh();
   });
  } catch {
   setError("No se pudo actualizar la información. Inténtalo nuevamente.");
  }
 }, [router, startTransition]);

 useEffect(() => {
  if (mode !== "live") return;

  const delay = intervalMs(interval);
  if (!delay) return;

  const timer = window.setInterval(() => {
   if (document.visibilityState === "visible") refreshNow();
  }, delay);

  return () => window.clearInterval(timer);
 }, [interval, mode, refreshNow]);

 return (
  <div className="rounded-2xl border border-[#e8e8e8] bg-[#fafafa] p-4">
   <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
    <div>
     <AnalyticsLastUpdated timestamp={lastUpdated} />
     {note && <p className="mt-2 text-sm text-[#4d4d4d]">{note}</p>}
     {mode === "live" && (
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#11518b]">
       LIVE · Autoactualización: {intervalLabels[interval]}
      </p>
     )}
     {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>

    {mode !== "disabled" && (
     <div className="flex flex-wrap items-center gap-3">
      {mode === "live" && (
       <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-[#4d4d4d]">
        <label htmlFor="analytics-refresh-interval">Autoactualización</label>
        <select
         id="analytics-refresh-interval"
         value={interval}
         onChange={(event) =>
          setIntervalValue(event.target.value as RefreshInterval)
         }
         className={`${design.control} w-auto`}
        >
         <option value="off">Apagado</option>
         <option value="30">30 segundos</option>
         <option value="60">60 segundos</option>
         <option value="120">2 minutos</option>
        </select>
       </div>
      )}

      <AdminButton variant="outline" onClick={refreshNow} busy={isPending} busyLabel="Actualizando...">Actualizar ahora</AdminButton>
     </div>
    )}
   </div>
  </div>
 );
}
