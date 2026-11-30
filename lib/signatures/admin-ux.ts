export const SIGNATURE_STATUS_LABELS: Readonly<Record<string, string>> = Object.freeze({
  draft: "Borrador",
  sent: "Enviado",
  viewed: "Visto",
  partially_signed: "Firmado parcialmente",
  completed: "Completado",
  voided: "Cancelado",
  expired: "Expirado",
  archived: "Archivado",
});

export function signatureStatusLabel(status: string) {
  return SIGNATURE_STATUS_LABELS[status] ?? "Estado desconocido";
}

/** Date input default for a new copy, interpreted as a Puerto Rico calendar date. */
export function defaultSignatureExpirationDateInput(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Puerto_Rico",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const date = new Date(Date.UTC(year, month - 1, day + 30));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function signatureStatusTone(status: string) {
  if (status === "completed") return "bg-green-100 text-green-800";
  if (status === "sent" || status === "viewed" || status === "partially_signed") return "bg-blue-100 text-blue-800";
  if (status === "draft") return "bg-amber-100 text-amber-900";
  return "bg-slate-200 text-slate-700";
}

export type SignatureOperationalParticipant = Readonly<{
  name: string;
  role: string;
  routingOrder: number | null;
  status: string;
  isBrokerFinalSigner?: boolean;
}>;

export function signatureDeliveryLabel(status: string | null | undefined) {
  if (!status) return "Sin invitaciones";
  const labels: Readonly<Record<string,string>> = {
    pending: "Invitación pendiente de envío",
    processing: "Enviando invitación...",
    sent: "Entrega pendiente de confirmar",
    accepted: "Resend aceptó la invitación; entrega pendiente de confirmar",
    unconfirmed: "No se pudo confirmar el resultado del envío",
    delivered: "Invitación entregada",
    delayed: "Entrega retrasada",
    failed: "No se pudo enviar la invitación",
    bounced: "El correo no se pudo entregar (rebote)",
    rejected: "El proveedor rechazó el correo",
    suppressed: "El proveedor suprimió el correo",
    cancelled: "Invitación cancelada",
  };
  return labels[status] ?? "Estado de entrega no confirmado";
}

export function signatureRequiresAttention(input: {
  status: string;
  deliveryStatus?: string | null;
  expiresAt?: string | Date | null;
  correctionPending?: boolean;
}) {
  if (input.deliveryStatus === "failed" || input.correctionPending) return true;
  if (input.status === "expired") return true;
  return Boolean(input.expiresAt && new Date(input.expiresAt).getTime() <= Date.now() &&
    ["sent", "viewed", "partially_signed"].includes(input.status));
}

export function signatureOperationalStatus(input: {
  status: string;
  participants?: readonly SignatureOperationalParticipant[];
  deliveryStatus?: string | null;
  expiresAt?: string | Date | null;
}) {
  const participants = input.participants ?? [];
  const completed = participants.filter((participant) => participant.status === "completed").length;
  if (input.deliveryStatus === "failed") return "La invitación requiere atención";
  if (input.status === "draft") return "Preparando documento";
  if (input.status === "completed") return "Firmas completadas";
  if (input.status === "voided") return "Solicitud cancelada";
  if (input.status === "archived") return "Solicitud archivada";
  if (input.status === "expired") return "Expiró antes de completarse";
  const waiting = participants.filter((participant) => !["completed", "revoked", "expired", "declined"].includes(participant.status));
  if (waiting.length) {
    const order = Math.min(...waiting.map((participant) => participant.routingOrder ?? 1));
    const current = waiting.filter((participant) => (participant.routingOrder ?? 1) === order);
    const label = current.length === 1 ? (current[0].isBrokerFinalSigner ? "la corredora" : current[0].role || current[0].name) : current.map((item) => item.role || item.name).join(" y ");
    return `Esperando la firma de ${label}`;
  }
  if (participants.length) return `${completed} de ${participants.length} firmas completadas`;
  return signatureStatusLabel(input.status);
}

export const SIGNATURE_EVENT_LABELS: Readonly<Record<string, string>> = Object.freeze({
  document_created: "Documento creado",
  version_created: "PDF preparado",
  participant_added: "Destinatario añadido",
  participant_updated: "Destinatario actualizado",
  participant_removed: "Destinatario eliminado",
  field_added: "Campo añadido",
  field_updated: "Campo actualizado",
  field_removed: "Campo eliminado",
  document_sent: "Solicitud enviada",
  invitation_issued: "Invitación preparada",
  invitation_delivery_attempted: "Envío de invitación iniciado",
  invitation_delivery_succeeded: "Proveedor aceptó la invitación; entrega pendiente de confirmar",
  invitation_delivery_failed: "No se pudo enviar la invitación",
  invitation_delivered: "Invitación entregada",
  invitation_viewed: "Invitación vista",
  consent_accepted: "Consentimiento aceptado",
  participant_completed: "Firma completada por un destinatario",
  document_completed: "Documento completado",
  document_voided: "Solicitud cancelada",
  document_expired: "Solicitud expirada",
});

export function signatureEventLabel(eventType: string) {
  return SIGNATURE_EVENT_LABELS[eventType] ?? "Actividad registrada";
}
