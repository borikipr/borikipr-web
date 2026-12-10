import StatusBadge from "@/components/admin/StatusBadge";
import type { AdminTone } from "@/components/admin/AdminDesign";
import { CANONICAL_LEAD_SOURCE_LABELS, type CanonicalLeadSourceType } from "@/lib/admin/queries/canonical-leads";

const tones: Record<string, AdminTone> = {
  new: "info",
  active: "positive",
  on_hold: "warning",
  do_not_contact: "danger",
  closed: "neutral",
  archived: "neutral",
  merged: "neutral",
};

export function LeadStatus({ status, label }: { status: string; label: string }) {
  return <StatusBadge tone={tones[status] ?? "neutral"}>{label}</StatusBadge>;
}

export function SourceBadge({ source }: { source: CanonicalLeadSourceType }) {
  return <StatusBadge tone="neutral">{CANONICAL_LEAD_SOURCE_LABELS[source]}</StatusBadge>;
}
