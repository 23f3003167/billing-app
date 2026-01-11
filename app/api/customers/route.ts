import { NextRequest, NextResponse } from 'next/server'
import { supabase } from "@/lib/supabaseClient"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (id) {
      const { data: allCustomers, error: allCustomersError } = await supabase.from('customers').select('*').eq('id', id).single()
      console.log('All Customers:', allCustomers)
      if (allCustomersError) return NextResponse.json({ error: allCustomersError.message }, { status: 404 })
      return NextResponse.json({ customer: allCustomers })
    }

    const { data: allCustomers, error: allCustomersError} = await supabase.from('customers').select('*')
    if (allCustomersError) return NextResponse.json({ error: allCustomersError.message }, { status: 500 })
    return NextResponse.json({ customers: allCustomers })
  } catch (e) {
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { data, error } = await supabase.from('customers').insert([body]).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ customer: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing customer ID' }, { status: 400 })

    const body = await req.json()
    const { data, error } = await supabase.from('customers').update(body).eq('id', id).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ customer: data })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing customer ID' }, { status: 400 })

  const { error } = await supabase.from('customers').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true }, { status: 200 })
}