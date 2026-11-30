BEGIN;

-- Keep a minimal, immutable deletion receipt without retaining the deleted
-- document row or its transaction evidence. The document ID intentionally has
-- no FK so the receipt survives the deletion.
CREATE TABLE public.signature_document_deletion_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL UNIQUE,
  actor_admin_id uuid NOT NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  reason text NULL CHECK (reason IS NULL OR char_length(btrim(reason)) BETWEEN 1 AND 500),
  title_sha256 text NOT NULL CHECK (title_sha256 ~ '^[0-9a-f]{64}$'),
  source_sha256 text NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  final_pdf_sha256 text NULL CHECK (final_pdf_sha256 IS NULL OR final_pdf_sha256 ~ '^[0-9a-f]{64}$'),
  certificate_sha256 text NULL CHECK (certificate_sha256 IS NULL OR certificate_sha256 ~ '^[0-9a-f]{64}$'),
  lifecycle_status text NOT NULL CHECK (lifecycle_status IN ('draft','completed','voided','expired','archived')),
  removed_row_counts jsonb NOT NULL CHECK (jsonb_typeof(removed_row_counts)='object' AND char_length(removed_row_counts::text)<=4000),
  removed_artifact_count integer NOT NULL CHECK (removed_artifact_count BETWEEN 0 AND 3)
);

CREATE FUNCTION public.signature_document_deletion_events_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'signature document deletion evidence is immutable';
END;
$$;

CREATE TRIGGER signature_document_deletion_events_immutable_trigger
BEFORE UPDATE OR DELETE ON public.signature_document_deletion_events
FOR EACH ROW EXECUTE FUNCTION public.signature_document_deletion_events_immutable();

CREATE OR REPLACE FUNCTION public.signature_test_cleanup_permitted(target_document_id uuid)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.signature_test_cleanup_events cleanup
    WHERE cleanup.document_id=target_document_id
  ) OR EXISTS (
    SELECT 1 FROM public.signature_document_deletion_events cleanup
    WHERE cleanup.document_id=target_document_id
  );
$$;

COMMIT;
