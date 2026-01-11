import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { product_id, product_name, qty = 1, supplier = null } = body
    if (!product_id) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 })

    const payload = {
      product_id: String(product_id),
      product_name: product_name ?? null,
      qty: Number(qty) || 1,
      supplier,
      status: 'requested',
    }

    const { data, error } = await supabase.from('purchase_orders').insert([payload]).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ purchase_order: data }, { status: 201 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}