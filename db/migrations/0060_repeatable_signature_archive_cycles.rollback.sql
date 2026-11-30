BEGIN;

CREATE OR REPLACE FUNCTION public.signature_enforce_operational_hide_immutability()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.operationally_hidden_at IS NOT NULL AND (
    NEW.operationally_hidden_at IS DISTINCT FROM OLD.operationally_hidden_at
    OR NEW.operationally_hidden_by_admin_id IS DISTINCT FROM OLD.operationally_hidden_by_admin_id
    OR NEW.operationally_hidden_reason IS DISTINCT FROM OLD.operationally_hidden_reason
  ) THEN
    RAISE EXCEPTION 'signature operational removal evidence is immutable';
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
    RAISE EXCEPTION 'signature operational restoration evidence is immutable';
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
