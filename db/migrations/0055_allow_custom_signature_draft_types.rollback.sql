BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
      FROM public.signature_documents
     WHERE document_type NOT IN (
       'ordinary_brokerage_agreement',
       'buyer_representation_agreement',
       'listing_related_agreement',
       'ordinary_transaction_addendum',
       'lease',
       'transaction_acknowledgment',
       'ordinary_offer_or_contract',
       'deed',
       'mortgage',
       'power_of_attorney',
       'sworn_statement',
       'affidavit',
       'notarized_document',
       'witnessed_document',
       'property_registry_instrument',
       'foreclosure_default_acceleration_notice',
       'inheritance_or_succession',
       'judicial_filing',
       'externally_controlled_execution'
     )
  ) THEN
    RAISE EXCEPTION 'Cannot roll back while custom signature document types exist';
  END IF;
END;
$$;

ALTER TABLE public.signature_documents
  DROP CONSTRAINT signature_documents_type_check;

ALTER TABLE public.signature_documents
  ADD CONSTRAINT signature_documents_type_check CHECK (
    document_type IN (
      'ordinary_brokerage_agreement',
      'buyer_representation_agreement',
      'listing_related_agreement',
      'ordinary_transaction_addendum',
      'lease',
      'transaction_acknowledgment',
      'ordinary_offer_or_contract',
      'deed',
      'mortgage',
      'power_of_attorney',
      'sworn_statement',
      'affidavit',
      'notarized_document',
      'witnessed_document',
      'property_registry_instrument',
      'foreclosure_default_acceleration_notice',
      'inheritance_or_succession',
      'judicial_filing',
      'externally_controlled_execution'
    )
  );

COMMIT;
