import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET() {
  try {
    const { data: invoices, error } = await supabase.from('invoices').select('id, customer_id, total_amount, status, due_date, created_at')
    if (error) throw error

    // Filter outstanding invoices (not paid)
    // Decide how to find customer id and due date across schema variations
    const customerIdCandidates = ['customer_id','customer','party_id','customerid','customerId','bill_to']
    const dueCandidates = ['due_date','dueDate','date','created_at']

    const outstanding = (invoices || []).filter((inv: any) => {
      const status = (inv.status || '').toString().toLowerCase()
      return status !== 'paid'
    })

    const now = new Date()

    // Build per-customer aging buckets
    const perCustomer = new Map<string, any>()

    outstanding.forEach((inv: any) => {
      const foundCust = customerIdCandidates.map(k => inv[k]).find((v) => v !== undefined && v !== null)
      const custId = foundCust ? String(foundCust) : 'unknown'

      const dueDateVal = dueCandidates.map(k => inv[k]).find((v) => v !== undefined && v !== null)
      const due = dueDateVal ? new Date(dueDateVal) : null
      const days = due ? Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)) : 0

      let bucket = '0-30'
      if (days > 90) bucket = '90+'
      else if (days > 60) bucket = '61-90'
      else if (days > 30) bucket = '31-60'

      const row = perCustomer.get(custId) || { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0, total: 0 }
      const amt = Number(inv.total_amount || inv.amount || 0)
      row[bucket] += amt
      row.total += amt
      perCustomer.set(custId, row)
    })

    // Fetch customer names for display (defensive: if no customers, continue)
    const custIds = Array.from(perCustomer.keys()).filter((id) => id !== 'unknown')
    let nameMap = new Map<string, string>()
    if (custIds.length > 0) {
      const { data: customers, error: custErr } = await supabase.from('customers').select('id, name').in('id', custIds)
      if (custErr) console.warn('Could not fetch customer names for aging', custErr)
      nameMap = new Map((customers || []).map((c: any) => [String(c.id), c.name]))
    }

    const result: any[] = []
    for (const [custId, buckets] of perCustomer.entries()) {
      result.push({ id: custId, name: nameMap.get(custId) || 'Unknown', buckets })
    }

    // Also compute rolling totals for chart
    const totals = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
    result.forEach((r) => {
      totals['0-30'] += Number(r.buckets['0-30'] || 0)
      totals['31-60'] += Number(r.buckets['31-60'] || 0)
      totals['61-90'] += Number(r.buckets['61-90'] || 0)
      totals['90+'] += Number(r.buckets['90+'] || 0)
    })

    return NextResponse.json({ parties: result, totals })
  } catch (err: any) {
    console.error('Aging error', err)
    const errObj = (err instanceof Error)
      ? { message: err.message, name: err.name, stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined }
      : (typeof err === 'object' ? { message: err.message || JSON.stringify(err), details: err } : { message: String(err) })
    return NextResponse.json({ error: errObj }, { status: 500 })
  }
}