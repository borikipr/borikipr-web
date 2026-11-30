import { signerRequiredProgress } from "@/lib/signatures/signer/required-fields";
import SignerActionForm from "./SignerActionForm";

type Fields = Parameters<typeof signerRequiredProgress>[0];

export default function SignerCompletionForm({ fields, csrf }: { fields: Fields; csrf: string }) {
  const { pending } = signerRequiredProgress(fields);
  return (
    <SignerActionForm
      action="/api/signatures/session/complete"
      destination="/firmar/completado"
      blocked={pending.length > 0}
      errorMessage="No se pudo confirmar la participación. Verifica tu conexión. Si la sesión sigue abierta, intenta nuevamente."
      className="signer-complete-bar"
    >
      <input type="hidden" name="csrf" value={csrf} />
      {pending.length > 0 && (
        <p id="signer-completion-pending" role="status" className="flex-1 px-2 text-sm">
          Completa los campos requeridos para finalizar. {pending.length === 1 ? "Queda 1 pendiente." : `Quedan ${pending.length} pendientes.`}
        </p>
      )}
      <button
        aria-describedby={pending.length ? "signer-completion-pending" : undefined}
        className="min-h-12 w-full rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white disabled:opacity-50 sm:w-auto"
      >
        Finalizar
      </button>
    </SignerActionForm>
  );
}
