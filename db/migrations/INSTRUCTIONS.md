Apply the migration to create the `purchase_orders` table in your Supabase Postgres database.

Options:

1) Supabase SQL Editor (recommended)
   - Open your Supabase project dashboard -> SQL Editor -> New Query
   - Copy the contents of `db/migrations/001_create_purchase_orders.sql` and run the query

2) psql (local / CI)
   - Obtain the database URL (found in Supabase project settings -> Database -> Connection string)
   - Run:
     psql "postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require" -f db/migrations/001_create_purchase_orders.sql

3) Supabase CLI (if you use migrations)
   - If your project uses Supabase CLI migrations, add the SQL to your migrations folder and run `supabase db push` or follow your project's migration flow.

After applying the migration:

- Verify the `purchase_orders` table exists and has columns: id, product_id, product_name, qty, status, supplier, requested_by, expected_date, created_at, updated_at.
- Test the API endpoints:
  - GET /api/dashboard/low-stock
  - POST /api/dashboard/reorder
  - GET /api/dashboard/purchase-orders
  - PATCH /api/dashboard/purchase-orders  (body: { id, status })

If you want, paste any API errors or the network response here and I will fix server or client code immediately.