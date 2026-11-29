BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
      FROM public.signature_documents
     WHERE status NOT IN ('draft', 'archived')
       AND document_type_approval_id IS NULL
       AND document_type_approval_reference = 'custom:' || document_type
  ) THEN
    RAISE EXCEPTION 'Cannot restore mandatory classification approvals while custom-type signature requests have been sent';
  END IF;
END;
$$;

ALTER TABLE public.signature_documents
  DROP CONSTRAINT signature_documents_send_governance_check,
  ADD CONSTRAINT signature_documents_send_governance_check CHECK (
    status IN ('draft', 'archived')
    OR (document_type_approval_id IS NOT NULL AND consent_version_id IS NOT NULL)
  );

COMMIT;
