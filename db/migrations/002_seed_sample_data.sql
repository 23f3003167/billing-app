-- Seed sample data for development/testing
-- WARNING: This script deletes existing rows in the target tables.
-- Run in Supabase SQL Editor or psql. If you want to keep existing data, comment out the DELETE sections.

BEGIN;

-- Cleanup (safe order: dependent tables first)
DELETE FROM public.purchase_orders;
DELETE FROM public.invoices;
DELETE FROM public.expenses;
DELETE FROM public.products;
DELETE FROM public.customers;

-- Insert sample customers
INSERT INTO public.customers (name, gst, phone, email, address, city, state, pincode, customer_type, created_at)
VALUES
('Tech Solutions Ltd', '29ABCDE1234F1Z5', '+91 9876543210', 'contact@techsolutions.com', '123 Business Park', 'Mumbai', 'Maharashtra', '400001', 'B2B', now()),
('ABC Enterprises', '27FGHIJ5678K2L6', '+91 9876543211', 'info@abcenterprises.com', '456 Industrial Area', 'Delhi', 'Delhi', '110001', 'B2B', now()),
('John Doe', NULL, '+91 9876543212', 'john@example.com', '789 Residential Area', 'Bangalore', 'Karnataka', '560001', 'B2C', now()),
('XYZ Corp', '33LMNOP9012Q3R7', '+91 9876543213', 'hello@xyzcorp.com', '88 Tech Avenue', 'Pune', 'Maharashtra', '411001', 'B2B', now()),
('Retail Store', NULL, NULL, 'retail@store.com', '12 Market St', 'Chennai', 'Tamil Nadu', '600001', 'B2C', now());

-- Insert sample products (various stocks to trigger low-stock alerts)
INSERT INTO public.products (name, description, category, brand, sku, hsn, rate, tax, stock, minstock, costprice, sellingprice, status, supplier, barcode, created_at)
VALUES
('Dell Latitude 7420', 'Business Laptop with Intel i7', 'Laptops', 'Dell', 'DL7420', '84713000', 45000, 18, 15, 5, 38000, 45000, 'active', 'Dell India', '1234567890123', now()),
('HP EliteBook 840', 'Professional Laptop for business use', 'Laptops', 'HP', 'HP840', '84713000', 38000, 18, 8, 3, 32000, 38000, 'active', 'HP India', '1234567890124', now()),
('MacBook Air M1', 'Apple Silicon M1 chip laptop', 'Laptops', 'Apple', 'MBA-M1', '84713000', 85000, 18, 5, 3, 75000, 85000, 'active', 'Apple India', '1234567890125', now()),
('USB Optical Mouse', 'Optical mouse', 'Peripherals', 'Logitech', 'LOGI-MO', '84716020', 499, 18, 50, 10, 300, 499, 'active', 'Logitech', '1234567890126', now()),
('Laser Printer', 'Office Printer', 'Printers', 'HP', 'HPP-1200', '84431900', 12000, 18, 2, 5, 8000, 12000, 'active', 'HP India', '1234567890127', now());

-- Insert sample invoices (spread over last 6 months, mix of PAID and SENT/OVERDUE)
INSERT INTO public.invoices (document_number, customer_id, created_at, due_date, total_amount, status, description)
VALUES
('INV-2025-008', (SELECT id FROM public.customers WHERE name = 'Tech Solutions Ltd' LIMIT 1), '2025-08-15', '2025-09-14', 45000, 'PAID', 'Monthly retainer - Aug 2025'),
('INV-2025-009', (SELECT id FROM public.customers WHERE name = 'ABC Enterprises' LIMIT 1), '2025-09-20', '2025-10-20', 52000, 'PAID', 'Consulting - Sep 2025'),
('INV-2025-010', (SELECT id FROM public.customers WHERE name = 'John Doe' LIMIT 1), '2025-10-10', '2025-11-09', 48000, 'SENT', 'Website development - partial payment'),
('INV-2025-011', (SELECT id FROM public.customers WHERE name = 'XYZ Corp' LIMIT 1), '2025-11-05', '2025-12-05', 62000, 'PAID', 'Hardware purchase - Nov 2025'),
('INV-2025-012', (SELECT id FROM public.customers WHERE name = 'Retail Store' LIMIT 1), '2025-12-18', '2026-01-17', 58000, 'SENT', 'Stock order - Dec 2025'),
('INV-2026-001', (SELECT id FROM public.customers WHERE name = 'ABC Enterprises' LIMIT 1), '2026-01-03', '2026-02-02', 68000, 'OVERDUE', 'New year order - Jan 2026');

-- Insert sample expenses (spread across months)
INSERT INTO public.expenses (date, amount, category, description)
VALUES
('2025-08-20', 32000, 'Rent', 'Office rent - Aug 2025'),
('2025-09-15', 38000, 'Salaries', 'Payroll Sep 2025'),
('2025-10-05', 35000, 'Utilities', 'Electricity & internet Oct 2025'),
('2025-11-15', 42000, 'Maintenance', 'Office maintenance Nov 2025'),
('2025-12-22', 40000, 'Marketing', 'Campaign Dec 2025'),
('2026-01-06', 45000, 'Salaries', 'Payroll Jan 2026');

-- Create sample purchase orders tied to products
-- Use product sku lookup to link product IDs
INSERT INTO public.purchase_orders (product_id, product_name, qty, unit_price, status, supplier, requested_by, expected_date, created_at)
SELECT id::text, name, 10, costprice, 'requested', supplier, 'system', now() + interval '7 days', now() FROM public.products WHERE sku = 'DL7420' LIMIT 1;

INSERT INTO public.purchase_orders (product_id, product_name, qty, unit_price, status, supplier, requested_by, expected_date, created_at)
SELECT id::text, name, 20, costprice, 'ordered', supplier, 'purchasing_user', now() + interval '14 days', now() FROM public.products WHERE sku = 'HP840' LIMIT 1;

INSERT INTO public.purchase_orders (product_id, product_name, qty, unit_price, status, supplier, requested_by, expected_date, created_at)
SELECT id::text, name, 5, costprice, 'received', supplier, 'system', now() - interval '3 days', now() FROM public.products WHERE sku = 'MBA-M1' LIMIT 1;

-- Check counts
SELECT 'customers' AS table, COUNT(*) AS rows FROM public.customers;
SELECT 'products' AS table, COUNT(*) AS rows FROM public.products;
SELECT 'invoices' AS table, COUNT(*) AS rows FROM public.invoices;
SELECT 'expenses' AS table, COUNT(*) AS rows FROM public.expenses;
SELECT 'purchase_orders' AS table, COUNT(*) AS rows FROM public.purchase_orders;

COMMIT;

-- End of seed script
