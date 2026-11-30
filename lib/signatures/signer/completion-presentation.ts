export type CompletionPresentationInput = Readonly<{
  documentStatus: string;
  finalized: boolean;
  activeParticipantCount: number;
  completedParticipantCount: number;
  finalization: "completed" | "awaiting_signers" | "processing" | "pending";
}>;

export type CompletionPresentation = Readonly<{ title: string; message: string }>;

export function completionPresentation(input: CompletionPresentationInput): CompletionPresentation {
  if (input.finalized && input.documentStatus === "completed") {
    return input.activeParticipantCount === 1
      ? { title: "Documento firmado", message: "El documento ha sido firmado correctamente. Todas las firmas requeridas han sido completadas." }
      : { title: "Documento firmado", message: "Todas las firmas requeridas han sido completadas correctamente." };
  }
  if (input.completedParticipantCount < input.activeParticipantCount) {
    return { title: "Firma completada", message: "Tu participación fue completada correctamente. El documento continuará con los demás firmantes." };
  }
  if (input.finalization === "pending") {
    return { title: "Firma registrada", message: "Tu firma fue registrada correctamente. La preparación del documento final está pendiente." };
  }
  return { title: "Firma completada", message: "Todas las firmas requeridas han sido completadas. Estamos preparando el documento final." };
}
