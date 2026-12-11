import StatusBadge from "@/components/admin/StatusBadge";
import type { AdminTone } from "@/components/admin/AdminDesign";
import { signatureStatusLabel } from "@/lib/signatures/admin-ux";

const requestTones: Readonly<Record<string, AdminTone>> = {
  draft: "pending", sent: "info", viewed: "info", partially_signed: "info",
  completed: "success", voided: "neutral", expired: "neutral", archived: "neutral",
};

export default function SignatureStatusBadge({ status }: { status: string }) {
  return <StatusBadge tone={requestTones[status] ?? "neutral"}>{signatureStatusLabel(status)}</StatusBadge>;
}
