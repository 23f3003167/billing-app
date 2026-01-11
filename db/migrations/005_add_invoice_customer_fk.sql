-- Migration: Add foreign key constraint from invoices.customer_id -> customers.id
-- This migration is non-destructive: it ensures types align and adds the FK as NOT VALID.
-- Run verification queries before validating the constraint.

BEGIN;

-- Ensure invoices.customer_id exists and is TEXT
ALTER TABLE IF EXISTS public.invoices
  ADD COLUMN IF NOT EXISTS customer_id TEXT;

-- If invoice.customer_id exists and is uuid, coerce to text safely
DO $$
DECLARE
  t text;
BEGIN
  SELECT data_type INTO t FROM information_schema.columns
    WHERE table_name='invoices' AND table_schema='public' AND column_name='customer_id';
  IF t = 'uuid' THEN
    EXECUTE 'ALTER TABLE public.invoices ALTER COLUMN customer_id TYPE TEXT USING customer_id::text';
  END IF;
END
$$;

-- Create index if not exists (should be created in previous migration but ensure it)
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON public.invoices (customer_id);

-- Add foreign key constraint as NOT VALID to avoid immediate failure on existing mismatches
ALTER TABLE IF EXISTS public.invoices
  ADD CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES public.customers(id) NOT VALID;

COMMIT;

-- Verification checklist (run these BEFORE attempting to VALIDATE the constraint):
-- 1) List any customer_id values in invoices that don't exist in customers:
--    SELECT customer_id, COUNT(*) FROM public.invoices WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM public.customers) GROUP BY customer_id ORDER BY COUNT(*) DESC LIMIT 100;
-- 2) Count mismatches:
--    SELECT COUNT(*) FROM public.invoices WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM public.customers);
-- 3) If count is zero, you can validate the constraint:
--    ALTER TABLE public.invoices VALIDATE CONSTRAINT fk_invoices_customer;
-- 4) If there are mismatches choose one:
--    a) Create placeholder customers for each missing id:
--       INSERT INTO public.customers (id, name, created_at) SELECT DISTINCT customer_id, ('Imported customer ' || customer_id), now() FROM public.invoices WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM public.customers);
--    b) Set invoices.customer_id to NULL for those rows:
--       UPDATE public.invoices SET customer_id = NULL WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM public.customers);
--    c) Map them to an existing customer via manual updates.
-- 5) After fixing mismatches, run VALIDATE CONSTRAINT to fully enforce the FK:
--    ALTER TABLE public.invoices VALIDATE CONSTRAINT fk_invoices_customer;

-- NOTE: VALIDATE CONSTRAINT will fail if mismatches remain. Using NOT VALID allows adding the constraint without immediately enforcing existing rows; validate after data is cleaned.
