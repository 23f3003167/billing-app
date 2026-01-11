import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET() {
  try {
    // Fetch recent invoices, expenses, and purchase orders (separately so we can inspect errors)
    const [invRes, expRes, poRes] = await Promise.all([
      supabase.from('invoices').select('id, document_number, customer_id, total_amount, status, created_at').order('created_at', { ascending: false }).limit(20),
      supabase.from('expenses').select('id, date, amount, category, description').order('date', { ascending: false }).limit(20),
      supabase.from('purchase_orders').select('id, product_id, product_name, qty, status, supplier, created_at').order('created_at', { ascending: false }).limit(20),
    ])

    if (invRes.error) throw invRes.error
    if (expRes.error) throw expRes.error
    if (poRes.error) throw poRes.error

    const invoices = invRes.data || []
    const expenses = expRes.data || []
    const pos = poRes.data || []

    console.log('Recent activity fetched', { invoices: invoices.length, expenses: expenses.length, pos: pos.length })

    // Fetch customers map for names (defensive)
    const { data: customers, error: custErr } = await supabase.from('customers').select('id, name')
    if (custErr) console.warn('Could not fetch customers', custErr.message || custErr)
    const customerMap = new Map((customers || []).map((c: any) => [String(c.id), c.name || '']))

    const items: any[] = []

    const invoiceIdCandidates = ['document_number']
    const customerIdCandidates = ['customer_id']

    invoices.forEach((inv: any) => {
      // robust invoice number
      const title = invoiceIdCandidates.map(k => inv[k]).find(Boolean) || 'Invoice'
      // robust customer id
      const custId = customerIdCandidates.map(k => inv[k]).find((v) => v !== undefined && v !== null)
      const custName = custId ? (customerMap.get(String(custId)) || null) : (inv.customer_name || inv.customerName || null)
      if (!custId && !custName) console.debug('Invoice missing customer reference', { invId: inv.id })

      items.push({
        id: `inv-${inv.id}`,
        type: 'invoice',
        title: title,
        description: `${custName || 'Customer'} • ₹${Number(inv.total_amount || 0).toLocaleString()}`,
        amount: Number(inv.total_amount || 0),
        status: inv.status || null,
        time: inv.created_at || inv.created_at === 0 ? inv.created_at : null,
      })
    })

    expenses.forEach((exp: any) => {
      items.push({
        id: `exp-${exp.id}`,
        type: 'expense',
        title: exp.category || 'Expense',
        description: exp.description || '',
        amount: Number(exp.amount || 0),
        status: null,
        time: exp.date || null,
      })
    })

    pos.forEach((po: any) => {
      items.push({
        id: `po-${po.id}`,
        type: 'purchase_order',
        title: po.product_name || 'PO',
        description: `${po.qty || 0} units • ${po.supplier || ''}`,
        amount: null,
        status: po.status || null,
        time: po.created_at || null,
      })
    })

    // Sort by time desc (safely). If time is missing, treat as 0.
    items.sort((a, b) => (Date.parse(b.time) || 0) - (Date.parse(a.time) || 0))

    return NextResponse.json({ items: items.slice(0, 20) })
  } catch (err: any) {
    console.error('Recent activity error', err)
    const errObj = (err instanceof Error)
      ? { message: err.message, name: err.name, stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined }
      : (typeof err === 'object' ? { message: err.message || JSON.stringify(err), details: err } : { message: String(err) })
    return NextResponse.json({ error: errObj }, { status: 500 })
  }
}