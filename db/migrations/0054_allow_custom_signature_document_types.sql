BEGIN;

ALTER TABLE public.signature_document_type_approvals
  DROP CONSTRAINT signature_type_approvals_document_type_check;

ALTER TABLE public.signature_document_type_approvals
  ADD CONSTRAINT signature_type_approvals_document_type_check CHECK (
    char_length(btrim(document_type)) BETWEEN 2 AND 120
    AND document_type !~ '[[:cntrl:]]'
  );

COMMIT;
