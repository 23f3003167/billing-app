-- Migration: Create purchase_orders table
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id TEXT NOT NULL,
  product_name TEXT,
  qty NUMERIC NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'requested', -- requested | ordered | received | cancelled
  supplier TEXT,
  requested_by TEXT,
  expected_date TIMESTAMP WITHOUT TIME ZONE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);
