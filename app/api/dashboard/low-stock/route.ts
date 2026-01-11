import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET(req: NextRequest) {
  try {
    const { data: products, error } = await supabase.from('products').select('*')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const items = (products || []).map((p: any) => {
      const stock = Number(p.stock ?? p.current_stock ?? p.stock_qty ?? 0)
      const min = Number(p.minStock ?? p.min_stock ?? p.minstock ?? 0)
      let status = 'ok'
      if (stock <= 0) status = 'critical'
      else if (stock <= min) status = 'warning'
      return {
        id: p.id,
        name: p.name,
        stock,
        minStock: min,
        status,
        supplier: p.supplier ?? null,
        raw: p,
      }
    }).filter((it: any) => it.stock <= it.minStock)

    return NextResponse.json({ items })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}