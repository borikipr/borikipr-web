BEGIN;

CREATE TABLE public.signature_template_deletion_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL UNIQUE,
  actor_admin_id uuid NOT NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  name_sha256 text NOT NULL CHECK (name_sha256 ~ '^[0-9a-f]{64}$'),
  snapshot_sha256 text NOT NULL CHECK (snapshot_sha256 ~ '^[0-9a-f]{64}$')
);

CREATE FUNCTION public.signature_template_deletion_events_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'signature template deletion evidence is immutable';
END;
$$;

CREATE TRIGGER signature_template_deletion_events_immutable_trigger
BEFORE UPDATE OR DELETE ON public.signature_template_deletion_events
FOR EACH ROW EXECUTE FUNCTION public.signature_template_deletion_events_immutable();

CREATE OR REPLACE FUNCTION public.signature_enforce_template_immutability()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source_document_id uuid;
BEGIN
  IF TG_OP='DELETE' THEN
    SELECT document_id INTO source_document_id
      FROM public.signature_document_versions WHERE id=OLD.source_document_version_id;
    IF source_document_id IS NOT NULL
      AND (public.signature_test_cleanup_permitted(source_document_id)
        OR EXISTS (SELECT 1 FROM public.signature_template_deletion_events e WHERE e.template_id=OLD.id)) THEN
      RETURN OLD;
    END IF;
    RAISE EXCEPTION 'signature template deletion requires an audited administrative operation';
  END IF;
  IF OLD.status='active' AND NEW.status='archived'
    AND NEW.id=OLD.id AND NEW.name=OLD.name AND NEW.description IS NOT DISTINCT FROM OLD.description
    AND NEW.document_type=OLD.document_type AND NEW.source_document_version_id=OLD.source_document_version_id
    AND NEW.locale=OLD.locale AND NEW.routing_mode=OLD.routing_mode
    AND NEW.requires_broker_signature=OLD.requires_broker_signature
    AND NEW.role_blueprint=OLD.role_blueprint AND NEW.field_blueprint=OLD.field_blueprint
    AND NEW.snapshot_sha256=OLD.snapshot_sha256 AND NEW.created_by_admin_id=OLD.created_by_admin_id
    AND NEW.created_at=OLD.created_at AND NEW.archived_at IS NOT NULL
    AND NEW.archived_by_admin_id IS NOT NULL AND NEW.archive_reason IS NOT NULL THEN RETURN NEW;
  END IF;
  RAISE EXCEPTION 'signature template snapshots are immutable';
END;
$$;

COMMIT;
