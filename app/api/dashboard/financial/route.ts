import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET() {
  try {
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    const sixMonthsAgoISO = sixMonthsAgo.toISOString()

    // Fetch invoices and expenses
    const { data: invoices, error: invoicesError } = await supabase
      .from('invoices')
      .select('created_at, total_amount, status')

    if (invoicesError) throw new Error(invoicesError.message)

    const { data: expenses, error: expensesError } = await supabase
      .from('expenses')
      .select('date, amount')

    if (expensesError) throw new Error(expensesError.message)

    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('stock, costprice')

    if (productsError) throw new Error(productsError.message)

    // Compute totals
    const totalPaid = invoices?.reduce((sum: number, inv: any) => {
      const status = (inv?.status ?? '').toString().toLowerCase()
      return sum + ((status === 'paid') ? Number(inv.total_amount || 0) : 0)
    }, 0) || 0

    const totalExpenses = expenses?.reduce((sum: number, exp: any) => sum + Number(exp?.amount || 0), 0) || 0

    const unpaidInvoices = invoices?.reduce((sum: number, inv: any) => {
      const status = (inv?.status ?? '').toString().toLowerCase()
      return sum + ((status !== 'paid') ? Number(inv.total_amount || 0) : 0)
    }, 0) || 0

    const unpaidCount = invoices?.reduce((c: number, inv: any) => {
      const status = (inv?.status ?? '').toString().toLowerCase()
      return c + (status !== 'paid' ? 1 : 0)
    }, 0) || 0

    const stockValue = products?.reduce((sum: number, p: any) => sum + (Number(p?.stock || 0) * Number(p?.costprice || 0)), 0) || 0

    const cashInHand = totalPaid - totalExpenses
    const bankBalance = cashInHand // placeholder; can be extended with accounts data

    // Build monthly revenue/expenses for last 6 months
    const monthlyMap = new Map<string, { revenue: number; expenses: number }>()
    const months: string[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      months.push(d.toLocaleString('en-US', { month: 'short' }))
      monthlyMap.set(d.toLocaleString('en-US', { month: 'short' }), { revenue: 0, expenses: 0 })
    }

    invoices?.forEach((inv: any) => {
      const d = new Date(inv.created_at)
      const m = d.toLocaleString('en-US', { month: 'short' })
      if (!monthlyMap.has(m)) return
      const entry = monthlyMap.get(m)!
      const status = (inv?.status ?? '').toString().toLowerCase()
      if (status === 'paid') entry.revenue += Number(inv.total_amount || 0)
      monthlyMap.set(m, entry)
    })

    expenses?.forEach((exp: any) => {
      const d = new Date(exp.date)
      const m = d.toLocaleString('en-US', { month: 'short' })
      if (!monthlyMap.has(m)) return
      const entry = monthlyMap.get(m)!
      entry.expenses += Number(exp.amount || 0)
      monthlyMap.set(m, entry)
    })

    const revenue = months.map((m) => {
      const en = monthlyMap.get(m) || { revenue: 0, expenses: 0 }
      return { month: m, revenue: en.revenue, expenses: en.expenses, profit: en.revenue - en.expenses }
    })

    return NextResponse.json({
      cashInHand,
      stockValue,
      bankBalance,
      unpaidInvoices,
      unpaidCount,
      revenue,
    })
  } catch (err) {
    console.error('Financial fetch error', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to fetch financials' }, { status: 500 })
  }
}