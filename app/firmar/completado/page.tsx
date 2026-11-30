import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { isSignerRuntimeEnabled } from "@/lib/signatures/public-config";
import { createSignatureDomainRuntime } from "@/lib/signatures/runtime";
import { COMPLETION_RECEIPT_COOKIE_NAME } from "@/lib/signatures/signer/cookie";
import { readCompletionReceipt } from "@/lib/signatures/signer/completion-receipt";
import { completionPresentation } from "@/lib/signatures/signer/completion-presentation";
import CompletionConfirmation from "./CompletionConfirmation";

export const dynamic = "force-dynamic";

type CompletionDocumentState = {
  document_status: string;
  finalized_at: string | Date | null;
  final_r2_key: string | null;
  final_pdf_sha256: string | null;
  active_participant_count: number;
  completed_participant_count: number;
};

export default async function SigningCompletedPage() {
  if (!isSignerRuntimeEnabled()) notFound();
  const receiptValue = (await cookies()).get(COMPLETION_RECEIPT_COOKIE_NAME)?.value;
  const receipt = readCompletionReceipt(receiptValue);
  if (!receipt) notFound();

  let documentState: CompletionDocumentState | null = null;
  try {
    const { database } = createSignatureDomainRuntime();
    const rows = await database.unsafe<CompletionDocumentState>(
      `SELECT d.status AS document_status, v.finalized_at, v.final_r2_key, v.final_pdf_sha256,
              count(p.id) FILTER (WHERE p.removed_at IS NULL)::integer AS active_participant_count,
              count(p.id) FILTER (WHERE p.removed_at IS NULL AND p.status='completed')::integer AS completed_participant_count
         FROM public.signature_documents d
         JOIN public.signature_document_versions v ON v.id=d.active_version_id
         LEFT JOIN public.signature_participants p ON p.document_version_id=v.id
        WHERE d.id=$1::uuid AND v.id=$2::uuid
        GROUP BY d.status, v.finalized_at, v.final_r2_key, v.final_pdf_sha256`,
      [receipt.documentId, receipt.documentVersionId]
    );
    documentState = rows[0] ?? null;
  } catch {
    // Do not ask the signer to repeat a signature that has already been saved.
    notFound();
  }
  if (!documentState) notFound();

  const presentation = completionPresentation({
    documentStatus: documentState.document_status,
    finalized: Boolean(documentState.finalized_at && documentState.final_r2_key && documentState.final_pdf_sha256),
    activeParticipantCount: documentState.active_participant_count,
    completedParticipantCount: documentState.completed_participant_count,
    finalization: receipt.finalization,
  });
  const finalizationPending = presentation.title === "Firma registrada";

  return <CompletionConfirmation presentation={presentation} finalizationPending={finalizationPending} />;
}
