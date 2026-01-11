import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function POST(req: NextRequest) {
  try {
    // Find low-stock products
    const { data: products, error: prodErr } = await supabase.from('products').select('id, name, stock, minstock, costprice, supplier, sku')
    if (prodErr) throw prodErr

    const low = (products || []).filter((p: any) => Number(p.stock || 0) <= Number(p.minstock || 0))
    if (low.length === 0) return NextResponse.json({ message: 'No low stock items' })

    const inserts = low.map((p: any) => {
      const qty = Math.max(1, (Number(p.minstock || 0) - Number(p.stock || 0)) + 10)
      return {
        product_id: String(p.id),
        product_name: p.name,
        qty,
        unit_price: Number(p.costprice || 0),
        status: 'requested',
        supplier: p.supplier || null,
        requested_by: 'system',
      }
    })

    const { data: created, error: insertErr } = await supabase.from('purchase_orders').insert(inserts).select()
    if (insertErr) throw insertErr

    return NextResponse.json({ created: created || [], count: (created || []).length })
  } catch (err) {
    console.error('Reorder all error', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to reorder all' }, { status: 500 })
  }
}