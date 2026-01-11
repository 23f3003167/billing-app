-- Migration: Create placeholder customers for missing invoices.customer_id values
-- Inserts customers with id = invoices.customer_id when customers.id is TEXT. If customers.id is UUID, it will log a notice and not attempt mass changes.
-- Run this after running the migrations that add invoice.customer_id (e.g., 004) and add the FK as NOT VALID (005).

BEGIN;

DO $$
DECLARE
  cust_id_type text;
  inserted_count int;
BEGIN
  SELECT data_type INTO cust_id_type
    FROM information_schema.columns
    WHERE table_schema='public' AND table_name='customers' AND column_name='id';

  IF cust_id_type = 'text' THEN
    -- Insert placeholder customers for invoice customer_id values not present in customers
    INSERT INTO public.customers (id, name, created_at)
    SELECT DISTINCT customer_id AS id, ('Imported customer ' || left(customer_id, 50)) AS name, now()
    FROM public.invoices
    WHERE customer_id IS NOT NULL AND customer_id <> '' AND customer_id NOT IN (SELECT id FROM public.customers);

    GET DIAGNOSTICS inserted_count = ROW_COUNT;
    RAISE NOTICE 'Inserted % placeholder customers.', inserted_count;
  ELSE
    RAISE NOTICE 'customers.id is of type %; skipping automatic placeholder creation. Please run a manual mapping for invoices with missing customers.', cust_id_type;
  END IF;
END
$$;

COMMIT;

-- Verification queries:
-- 1) See how many placeholder customers were created:
--    SELECT COUNT(*) FROM public.customers WHERE name LIKE 'Imported customer %';
-- 2) Confirm there are no more missing invoice customer references:
--    SELECT COUNT(*) FROM public.invoices WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM public.customers);
-- 3) If no missing references remain, validate the FK created in migration 005:
--    ALTER TABLE public.invoices VALIDATE CONSTRAINT fk_invoices_customer;