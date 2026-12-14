"use client";

import type { ComponentProps } from "react";
import { AdminDialog } from "@/components/admin/AdminDialog";

// Closing a signature dialog also discards its unsaved form inputs.
export function SignatureActionDialog(props: ComponentProps<typeof AdminDialog>) {
  return props.open ? <AdminDialog {...props} /> : null;
}
