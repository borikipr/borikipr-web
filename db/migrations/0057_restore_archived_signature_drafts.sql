BEGIN;

-- Older versions represented an archived draft with status='archived' and
-- then made that row immutable. Permit restoring only an intact, never-sent
-- draft; all signing and completion evidence remains immutable.
CREATE OR REPLACE FUNCTION public.signature_enforce_document_transition()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE allowed boolean := false;
BEGIN
  IF NEW.status = OLD.status THEN allowed := true;
  ELSIF OLD.status = 'draft' AND NEW.status IN ('sent','archived') THEN allowed := true;
  ELSIF OLD.status = 'archived' AND NEW.status = 'draft' THEN allowed := true;
  ELSIF OLD.status = 'sent' AND NEW.status IN ('viewed','partially_signed','completed') THEN allowed := true;
  ELSIF OLD.status = 'viewed' AND NEW.status IN ('partially_signed','completed') THEN allowed := true;
  ELSIF OLD.status = 'partially_signed' AND NEW.status = 'completed' THEN allowed := true;
  ELSIF OLD.status NOT IN ('completed','voided','archived') AND NEW.status = 'voided' THEN allowed := true;
  ELSIF OLD.status IN ('sent','viewed','partially_signed') AND NEW.status = 'expired' THEN allowed := true;
  END IF;
  IF NOT allowed THEN RAISE EXCEPTION 'illegal signature document state transition: % -> %', OLD.status, NEW.status; END IF;
  IF OLD.status='archived' AND NEW IS DISTINCT FROM OLD AND NOT (
    NEW.status='draft' AND NEW.active_version_id=OLD.active_version_id
    AND NEW.archived_at IS NULL AND NEW.archived_by_admin_id IS NULL AND NEW.archive_reason IS NULL
    AND NEW.deleted_at IS NULL AND NEW.deleted_by_admin_id IS NULL
    AND EXISTS (SELECT 1 FROM public.signature_document_versions v
      WHERE v.id=OLD.active_version_id AND v.document_id=OLD.id AND v.source_deleted_at IS NULL AND v.locked_at IS NULL)
  ) THEN RAISE EXCEPTION 'archived signature draft evidence is immutable'; END IF;
  IF OLD.status='draft' AND NEW.status='sent' AND (
    NEW.active_version_id IS NULL
    OR NOT EXISTS (SELECT 1 FROM public.signature_document_versions v WHERE v.id=NEW.active_version_id AND v.document_id=NEW.id AND v.locked_at IS NOT NULL AND v.field_definition_sha256 IS NOT NULL)
    OR NOT EXISTS (SELECT 1 FROM public.signature_participants p WHERE p.document_version_id=NEW.active_version_id)
    OR NOT EXISTS (SELECT 1 FROM public.signature_fields f WHERE f.document_version_id=NEW.active_version_id)
    OR EXISTS (SELECT 1 FROM public.signature_participants p WHERE p.document_version_id=NEW.active_version_id AND NOT EXISTS (SELECT 1 FROM public.signature_fields f WHERE f.document_version_id=NEW.active_version_id AND f.participant_id=p.id AND f.required))
  ) THEN RAISE EXCEPTION 'signature send requires a locked version and required fields for every participant'; END IF;
  IF NEW.status='completed' AND OLD.status<>'completed' AND (
    NOT EXISTS (SELECT 1 FROM public.signature_document_versions v WHERE v.id=NEW.active_version_id AND v.finalized_at IS NOT NULL)
    OR NOT EXISTS (SELECT 1 FROM public.signature_participants p WHERE p.document_version_id=NEW.active_version_id)
    OR EXISTS (SELECT 1 FROM public.signature_participants p WHERE p.document_version_id=NEW.active_version_id AND p.status<>'completed')
  ) THEN RAISE EXCEPTION 'signature completion requires a finalized version and completed participants'; END IF;
  IF OLD.status NOT IN ('draft') AND NEW.active_version_id IS DISTINCT FROM OLD.active_version_id THEN RAISE EXCEPTION 'active signature version is immutable after send'; END IF;
  IF OLD.status NOT IN ('draft') AND (
    NEW.canonical_lead_id IS DISTINCT FROM OLD.canonical_lead_id OR NEW.lead_group_id IS DISTINCT FROM OLD.lead_group_id
    OR NEW.title IS DISTINCT FROM OLD.title OR NEW.document_type IS DISTINCT FROM OLD.document_type
    OR NEW.document_type_approval_reference IS DISTINCT FROM OLD.document_type_approval_reference
    OR NEW.created_by_admin_id IS DISTINCT FROM OLD.created_by_admin_id OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
    OR NEW.sent_at IS DISTINCT FROM OLD.sent_at OR NEW.created_at IS DISTINCT FROM OLD.created_at
  ) THEN RAISE EXCEPTION 'sent signature document identity is immutable'; END IF;
  IF OLD.completed_at IS NOT NULL AND NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN RAISE EXCEPTION 'signature document completion timestamp is immutable'; END IF;
  IF OLD.voided_at IS NOT NULL AND (NEW.voided_at IS DISTINCT FROM OLD.voided_at OR NEW.void_reason IS DISTINCT FROM OLD.void_reason) THEN RAISE EXCEPTION 'signature document void evidence is immutable'; END IF;
  NEW.row_version := OLD.row_version + 1; NEW.updated_at := now(); RETURN NEW;
END;
$$;

COMMIT;
