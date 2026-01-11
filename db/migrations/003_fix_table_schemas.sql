-- Migration: Ensure schema supports the seed & app expectations
-- Adds missing columns and sets sensible defaults without destructive changes.
-- Run this in Supabase SQL Editor before running seed SQL (or immediately after if you already ran it and saw errors).

BEGIN;

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------
-- Customers
-- -----------------------------
ALTER TABLE IF EXISTS public.customers
  ADD COLUMN IF NOT EXISTS gst_number TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS pincode TEXT,
  ADD COLUMN IF NOT EXISTS customer_type TEXT,
  ADD COLUMN IF NOT EXISTS created_date TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now();

-- If id column exists but is not text, keep it. Otherwise, add a text id defaulting to gen_random_uuid()
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='customers' AND column_name='id'
  ) THEN
    ALTER TABLE public.customers ADD COLUMN id TEXT DEFAULT gen_random_uuid()::text;
  ELSE
    -- try to coerce id to text if it's not already text (safe: only alter type if currently UUID)
    PERFORM (
      CASE WHEN (SELECT data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='customers' AND column_name='id') = 'uuid' THEN
        EXECUTE 'ALTER TABLE public.customers ALTER COLUMN id TYPE TEXT USING id::text'
      ELSE NULL END
    );
  END IF;
END $$;

-- -----------------------------
-- Products
-- -----------------------------
ALTER TABLE IF EXISTS public.products
  ADD COLUMN IF NOT EXISTS hsn TEXT,
  ADD COLUMN IF NOT EXISTS tax NUMERIC,
  ADD COLUMN IF NOT EXISTS stock NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS minstock NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS costprice NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sellingprice NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lastupdated TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  ADD COLUMN IF NOT EXISTS status TEXT;

-- Ensure sku exists and is indexed for lookups
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS sku TEXT;
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products (sku);

-- Coerce hsn numeric to text for safety (if hsn exists and isn't text, keep both as text column was added above)

-- -----------------------------
-- Invoices
-- -----------------------------
ALTER TABLE IF EXISTS public.invoices
  ADD COLUMN IF NOT EXISTS document_number TEXT,
  ADD COLUMN IF NOT EXISTS customer_id TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  ADD COLUMN IF NOT EXISTS due_date TIMESTAMP WITHOUT TIME ZONE,
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT;

CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON public.invoices (created_at);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON public.invoices (customer_id);

-- -----------------------------
-- Expenses
-- -----------------------------
ALTER TABLE IF EXISTS public.expenses
  ADD COLUMN IF NOT EXISTS date TIMESTAMP WITHOUT TIME ZONE,
  ADD COLUMN IF NOT EXISTS amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT;

CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses (date);

-- -----------------------------
-- Purchase Orders (already exists in migration 001, but ensure columns exist)
-- -----------------------------
ALTER TABLE IF EXISTS public.purchase_orders
  ADD COLUMN IF NOT EXISTS product_id TEXT,
  ADD COLUMN IF NOT EXISTS product_name TEXT,
  ADD COLUMN IF NOT EXISTS qty NUMERIC DEFAULT 1,
  ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'requested',
  ADD COLUMN IF NOT EXISTS supplier TEXT,
  ADD COLUMN IF NOT EXISTS requested_by TEXT,
  ADD COLUMN IF NOT EXISTS expected_date TIMESTAMP WITHOUT TIME ZONE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_purchase_orders_product_id ON public.purchase_orders (product_id);

-- -----------------------------
-- Small data hygiene (optional): set missing created_at timestamps to now()
-- -----------------------------
UPDATE public.customers SET created_at = now() WHERE created_at IS NULL;
UPDATE public.products SET created_at = now() WHERE created_at IS NULL;
UPDATE public.invoices SET created_at = now() WHERE created_at IS NULL;
UPDATE public.purchase_orders SET created_at = now() WHERE created_at IS NULL;

COMMIT;

-- End of migration
