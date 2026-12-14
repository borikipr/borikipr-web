import "server-only";

import { redirect } from "next/navigation";
import { AdminAccessError, requireModuleAccess } from "@/lib/admin/access-context";
import type { AccessLevel, ModuleKey } from "@/lib/admin/access-types";

export async function requireModulePageAccess(moduleKey: ModuleKey, level: AccessLevel = "view") {
  try {
    return await requireModuleAccess(moduleKey, level);
  } catch (error) {
    if (error instanceof AdminAccessError && error.code === "unauthenticated") redirect("/admin/login");
    redirect("/admin/sin-acceso");
  }
}

/** Convert only expected access denials into navigation from an interactive form. */
export function redirectDeniedAction(error: unknown): never {
  if (!(error instanceof AdminAccessError)) throw error;
  redirect(error.code === "unauthenticated" ? "/admin/login" : "/admin/sin-acceso");
}
