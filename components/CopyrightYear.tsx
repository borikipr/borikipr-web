"use client";

import { useSyncExternalStore } from "react";
import { copyrightYear } from "@/lib/copyright-year";

function subscribe(refresh: () => void) {
  // Puerto Rico observes UTC-4 year-round. Recheck daily and on tab resume.
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    refresh();
    const midnight = Date.UTC(copyrightYear() + 1, 0, 1, 4);
    timer = window.setTimeout(schedule, Math.max(1000, Math.min(86_400_000, midnight - Date.now())));
  }
  schedule();
  document.addEventListener("visibilitychange", schedule);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
  };
}

export default function CopyrightYear({ initial }: { initial: number }) {
  // The first client render must use the year serialized with this page.
  return useSyncExternalStore(subscribe, copyrightYear, () => initial);
}
