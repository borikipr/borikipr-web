BEGIN;

-- Keep a single current visibility cycle on the request row while retaining
-- every archive/restore action in the append-only governance event history.
CREATE OR REPLACE FUNCTION public.signature_enforce_operational_hide_immutability()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.operationally_hidden_at IS NOT NULL AND (
    NEW.operationally_hidden_at IS DISTINCT FROM OLD.operationally_hidden_at
    OR NEW.operationally_hidden_by_admin_id IS DISTINCT FROM OLD.operationally_hidden_by_admin_id
    OR NEW.operationally_hidden_reason IS DISTINCT FROM OLD.operationally_hidden_reason
  ) THEN
    IF OLD.operationally_restored_at IS NULL
      OR NEW.operationally_hidden_at IS NULL
      OR NEW.operationally_hidden_at <= OLD.operationally_hidden_at
      OR NEW.operationally_restored_at IS NOT NULL
      OR NEW.operationally_restored_by_admin_id IS NOT NULL
      OR NEW.operationally_restore_reason IS NOT NULL THEN
      RAISE EXCEPTION 'signature archive cycle must be restored before it can be archived again; prior evidence remains immutable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.signature_enforce_operational_restore_immutability()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.operationally_restored_at IS NOT NULL AND (
    NEW.operationally_restored_at IS DISTINCT FROM OLD.operationally_restored_at
    OR NEW.operationally_restored_by_admin_id IS DISTINCT FROM OLD.operationally_restored_by_admin_id
    OR NEW.operationally_restore_reason IS DISTINCT FROM OLD.operationally_restore_reason
  ) THEN
    IF NEW.operationally_restored_at IS NOT NULL
      OR NEW.operationally_restored_by_admin_id IS NOT NULL
      OR NEW.operationally_restore_reason IS NOT NULL
      OR NEW.operationally_hidden_at IS NULL
      OR NEW.operationally_hidden_at <= OLD.operationally_hidden_at
      OR NEW.operationally_hidden_by_admin_id IS NULL
      OR char_length(btrim(NEW.operationally_hidden_reason)) NOT BETWEEN 1 AND 500 THEN
      RAISE EXCEPTION 'signature restore evidence can only reset for a new archive cycle';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
