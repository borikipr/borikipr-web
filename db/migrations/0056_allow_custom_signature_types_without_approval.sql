BEGIN;

ALTER TABLE public.signature_documents
  DROP CONSTRAINT signature_documents_send_governance_check,
  ADD CONSTRAINT signature_documents_send_governance_check CHECK (
    status IN ('draft', 'archived')
    OR (
      consent_version_id IS NOT NULL
      AND (
        (
          document_type_approval_id IS NOT NULL
          AND document_type_approval_reference IS NOT NULL
        )
        OR (
          document_type_approval_id IS NULL
          AND document_type_approval_reference = 'custom:' || document_type
        )
      )
    )
  );

COMMIT;
