BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.signature_document_type_approvals
     WHERE document_type NOT IN (
       'ordinary_brokerage_agreement','buyer_representation_agreement','listing_related_agreement',
       'ordinary_transaction_addendum','lease','transaction_acknowledgment','ordinary_offer_or_contract',
       'deed','mortgage','power_of_attorney','sworn_statement','affidavit','notarized_document',
       'witnessed_document','property_registry_instrument','foreclosure_default_acceleration_notice',
       'inheritance_or_succession','judicial_filing','externally_controlled_execution'
     )
  ) THEN
    RAISE EXCEPTION 'Cannot remove custom classification metadata while custom classifications exist';
  END IF;
END;
$$;

ALTER TABLE public.signature_document_type_approvals
  DROP CONSTRAINT signature_type_approvals_scope_check,
  DROP COLUMN document_scope,
  DROP CONSTRAINT signature_type_approvals_document_type_check,
  ADD CONSTRAINT signature_type_approvals_document_type_check CHECK (
    document_type IN (
      'ordinary_brokerage_agreement','buyer_representation_agreement','listing_related_agreement',
      'ordinary_transaction_addendum','lease','transaction_acknowledgment','ordinary_offer_or_contract',
      'deed','mortgage','power_of_attorney','sworn_statement','affidavit','notarized_document',
      'witnessed_document','property_registry_instrument','foreclosure_default_acceleration_notice',
      'inheritance_or_succession','judicial_filing','externally_controlled_execution'
    )
  );

CREATE OR REPLACE FUNCTION public.signature_enforce_approval_immutability()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('approved','restricted','revoked','retired') THEN
    IF OLD.status='approved' AND NEW.status IN ('revoked','retired')
       AND NEW.document_type=OLD.document_type AND NEW.version_number=OLD.version_number
       AND NEW.display_name IS NOT DISTINCT FROM OLD.display_name AND NEW.description IS NOT DISTINCT FROM OLD.description
       AND NEW.permitted_signing_use IS NOT DISTINCT FROM OLD.permitted_signing_use
       AND NEW.approval_mode=OLD.approval_mode AND NEW.approval_snapshot_sha256=OLD.approval_snapshot_sha256
       AND NEW.approval_reference=OLD.approval_reference AND NEW.approval_date=OLD.approval_date
       AND NEW.reviewed_by IS NOT DISTINCT FROM OLD.reviewed_by AND NEW.source_reference IS NOT DISTINCT FROM OLD.source_reference
       AND NEW.effective_from=OLD.effective_from AND NEW.approved_at=OLD.approved_at
       AND NEW.approved_by_admin_id=OLD.approved_by_admin_id AND NEW.approver_role=OLD.approver_role
       AND NEW.entered_by_admin_id=OLD.entered_by_admin_id AND NEW.created_by_admin_id=OLD.created_by_admin_id
       AND NEW.counsel_name IS NOT DISTINCT FROM OLD.counsel_name AND NEW.counsel_law_firm IS NOT DISTINCT FROM OLD.counsel_law_firm
       AND NEW.external_reviewer_role IS NOT DISTINCT FROM OLD.external_reviewer_role
       AND NEW.legacy_imported=OLD.legacy_imported AND NEW.phase2m_legacy=OLD.phase2m_legacy AND NEW.created_at=OLD.created_at
       AND (NEW.status<>'revoked' OR NEW.revoked_at IS NOT NULL) AND (NEW.status<>'retired' OR NEW.retired_at IS NOT NULL)
    THEN RETURN NEW; END IF;
    IF NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'approved signature document classification is immutable'; END IF;
  END IF;
  IF OLD.status='draft' AND NEW.status NOT IN ('draft','pending') THEN RAISE EXCEPTION 'signature classification transition rejected'; END IF;
  IF OLD.status='pending' AND NEW.status NOT IN ('pending','approved','restricted') THEN RAISE EXCEPTION 'signature classification transition rejected'; END IF;
  RETURN NEW;
END;
$$;

COMMIT;
