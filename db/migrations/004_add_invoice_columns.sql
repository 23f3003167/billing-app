-- Migration: Add and backfill invoice columns safely
-- Adds customer_id and document_number only if missing, and backfills from existing columns (only when present)
-- Run this in Supabase SQL Editor and monitor update counts if table is large.

BEGIN;

ALTER TABLE IF EXISTS public.invoices
  ADD COLUMN IF NOT EXISTS customer_id TEXT,
  ADD COLUMN IF NOT EXISTS document_number TEXT;

DO $$
BEGIN
  -- Backfill customer_id from known candidate columns, only run UPDATE if the candidate column exists
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='customer') THEN
    EXECUTE $$UPDATE public.invoices SET customer_id = COALESCE(customer_id, customer::text) WHERE customer_id IS NULL OR customer_id = ''$$;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='customerid') THEN
    EXECUTE $$UPDATE public.invoices SET customer_id = COALESCE(customer_id, customerid::text) WHERE customer_id IS NULL OR customer_id = ''$$;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='party_id') THEN
    EXECUTE $$UPDATE public.invoices SET customer_id = COALESCE(customer_id, party_id::text) WHERE customer_id IS NULL OR customer_id = ''$$;
  END IF;

  -- Backfill document_number safely from common invoice number columns
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='document_no') THEN
    EXECUTE $$UPDATE public.invoices SET document_number = COALESCE(document_number, document_no::text) WHERE document_number IS NULL OR document_number = ''$$;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='invoice_number') THEN
    EXECUTE $$UPDATE public.invoices SET document_number = COALESCE(document_number, invoice_number::text) WHERE document_number IS NULL OR document_number = ''$$;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='number') THEN
    EXECUTE $$UPDATE public.invoices SET document_number = COALESCE(document_number, number::text) WHERE document_number IS NULL OR document_number = ''$$;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON public.invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_document_number ON public.invoices (document_number);

COMMIT;

-- Verification tips:
-- Run these BEFORE applying updates to see available candidate columns and counts:
-- SELECT column_name FROM information_schema.columns WHERE table_name='invoices' AND table_schema='public';
-- SELECT COUNT(*) FROM public.invoices WHERE document_number IS NOT NULL AND document_number <> '';
-- SELECT COUNT(*) FROM public.invoices WHERE document_no IS NOT NULL;
-- SELECT COUNT(*) FROM public.invoices WHERE invoice_number IS NOT NULL;
-- SELECT COUNT(*) FROM public.invoices WHERE number IS NOT NULL;
-- SELECT COUNT(*) FROM public.invoices WHERE customer_id IS NOT NULL AND customer_id <> '';
-- SELECT COUNT(*) FROM public.invoices WHERE customer IS NOT NULL;
