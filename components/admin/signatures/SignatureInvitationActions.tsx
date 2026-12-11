"use client";
import design from "@/components/admin/AdminDesign.module.css";

import { useActionState } from "react";
import {
  resendSignatureInvitationAction,
  type SignatureAdminActionState,
} from "@/app/admin/signatures/actions";

const INITIAL: SignatureAdminActionState = { ok: false, message: "" };

export default function SignatureInvitationActions({
  documentId,
  participantId,
  deliveryStatus,
}: {
  documentId: string;
  participantId: string;
  deliveryStatus: string | null;
}) {
  const [state, action, pending] = useActionState(
    resendSignatureInvitationAction,
    INITIAL,
  );

  return (
    <div className="mt-3 grid justify-items-start gap-2">
      <form action={action}>
        <input name="documentId" type="hidden" value={documentId} />
        <input name="participantId" type="hidden" value={participantId} />
        <button data-variant="outline" className={design.button} disabled={pending} type="submit">
          {pending
            ? "Procesando invitación..."
            : deliveryStatus === "pending"
              ? "Intentar envío pendiente"
              : "Reenviar invitación"}
        </button>
      </form>
      {state.message ? (
        <p
          aria-live="polite"
          className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-700"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
