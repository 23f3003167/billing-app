import { NextResponse } from 'next/server'
import { supabase } from "@/lib/supabaseClient"

export async function GET() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    console.log('Authenticated user:', user)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    const sixMonthsAgoISO = sixMonthsAgo.toISOString()

    console.log('Querying from:', sixMonthsAgoISO)

    // Get ALL invoices first (no filter) to debug
    const { data: allInvoices, error: allInvoicesError } = await supabase
      .from('invoices')
      .select('created_at, total_amount, status')

    // console.log('All invoices:', allInvoices)
    // console.log('All invoices error:', allInvoicesError)

    // Get invoices with filters
    const { data: invoices, error: invoiceError } = await supabase
      .from('invoices')
      .select('created_at, total_amount')
      .eq('status', 'PAID')
      .gte('created_at', sixMonthsAgoISO)

    // console.log('Filtered invoices:', invoices)
    // console.log('Invoice error:', invoiceError)

    if (invoiceError) {
      throw new Error(`Failed to fetch invoices: ${invoiceError.message}`)
    }

    // Get ALL expenses first (no filter) to debug
    const { data: allExpenses, error: allExpensesError } = await supabase
      .from('expenses')
      .select('date, amount')

    // console.log('All expenses:', allExpenses)
    // console.log('All expenses error:', allExpensesError)

    // Get expenses with filters
    const { data: expenses, error: expenseError } = await supabase
      .from('expenses')
      .select('date, amount')
      .gte('date', sixMonthsAgoISO)

    // console.log('Filtered expenses:', expenses)
    // console.log('Expense error:', expenseError)

    if (expenseError) {
      throw new Error(`Failed to fetch expenses: ${expenseError.message}`)
    }

    // Create a map to store aggregated data
    const monthlyData = new Map()

    // Initialize all months with zero values
    const months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan']
    months.forEach(month => {
      monthlyData.set(month, { revenue: 0, expenses: 0 })
    })

    // Process invoices
    invoices?.forEach((invoice) => {
      const date = new Date(invoice.created_at)
      const month = date.toLocaleString('en-US', { month: 'short' })
      
      const existing = monthlyData.get(month) || { revenue: 0, expenses: 0 }
      existing.revenue += invoice.total_amount || 0
      monthlyData.set(month, existing)
    })

    // Process expenses
    expenses?.forEach((expense) => {
      const date = new Date(expense.date)
      const month = date.toLocaleString('en-US', { month: 'short' })
      
      const existing = monthlyData.get(month) || { revenue: 0, expenses: 0 }
      existing.expenses += expense.amount || 0
      monthlyData.set(month, existing)
    })

    // Build final array in correct order
    const revenueData = months.map(month => {
      const data = monthlyData.get(month) || { revenue: 0, expenses: 0 }
      return {
        month,
        revenue: data.revenue,
        expenses: data.expenses,
        profit: data.revenue - data.expenses,
      }
    })

    // console.log('Revenue Data:', revenueData)
    return NextResponse.json({ revenue: revenueData })
  } catch (error) {
    console.error('Error fetching revenue data:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch revenue data' },
      { status: 500 }
    )
  }
}