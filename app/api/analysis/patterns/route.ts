import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

interface Pattern {
  type: string
  description: string
  severity: 'low' | 'medium' | 'high'
  examples: string[]
  amount?: number
  frequency?: string
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch last 90 days of transactions
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    const { data: transactions, error: txError } = await supabase
      .from('extracted_transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('transaction_date', ninetyDaysAgo.toISOString().split('T')[0])
      .order('transaction_date', { ascending: false })

    if (txError) {
      return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
    }

    if (!transactions || transactions.length === 0) {
      return NextResponse.json(
        { patterns: [], insights: 'Not enough transaction data to analyze patterns.' },
        { status: 200 }
      )
    }

    const patterns: Pattern[] = []

    // 1. Detect recurring expenses
    const merchantCounts: Record<string, number> = {}
    const merchantAmounts: Record<string, number> = {}
    transactions.forEach((tx: any) => {
      if (tx.merchant_name) {
        merchantCounts[tx.merchant_name] = (merchantCounts[tx.merchant_name] || 0) + 1
        merchantAmounts[tx.merchant_name] = (merchantAmounts[tx.merchant_name] || 0) + tx.amount
      }
    })

    Object.entries(merchantCounts).forEach(([merchant, count]) => {
      if (count >= 3) {
        patterns.push({
          type: 'recurring_expense',
          description: `Recurring transactions to ${merchant}`,
          severity: count >= 5 ? 'high' : 'medium',
          examples: transactions
            .filter((tx: any) => tx.merchant_name === merchant)
            .slice(0, 3)
            .map((tx: any) => `${tx.merchant_name} - ₹${tx.amount} on ${tx.transaction_date}`),
          frequency: `${count} times in 90 days`,
          amount: merchantAmounts[merchant],
        })
      }
    })

    // 2. Detect category overspending
    const categorySums: Record<string, number> = {}
    const categoryCounts: Record<string, number> = {}
    transactions.forEach((tx: any) => {
      if (tx.category) {
        categorySums[tx.category] = (categorySums[tx.category] || 0) + Math.abs(tx.amount)
        categoryCounts[tx.category] = (categoryCounts[tx.category] || 0) + 1
      }
    })

    const totalSpending = Object.values(categorySums).reduce((a, b) => a + b, 0)
    Object.entries(categorySums).forEach(([category, amount]) => {
      const percentage = (amount / totalSpending) * 100
      if (percentage > 20) {
        patterns.push({
          type: 'category_overspending',
          description: `High spending in ${category}`,
          severity: percentage > 30 ? 'high' : percentage > 25 ? 'medium' : 'low',
          examples: transactions
            .filter((tx: any) => tx.category === category)
            .slice(0, 3)
            .map((tx: any) => `${tx.original_description} - ₹${tx.amount}`),
          amount,
          frequency: `${categoryCounts[category]} transactions (${percentage.toFixed(1)}% of total)`,
        })
      }
    })

    // 3. Detect unusual/high-value transactions
    const avgTransaction = totalSpending / transactions.length
    const highValueTxs = transactions.filter((tx: any) => Math.abs(tx.amount) > avgTransaction * 2)
    if (highValueTxs.length > 0) {
      patterns.push({
        type: 'unusual_high_value',
        description: 'Unusual high-value transactions detected',
        severity: highValueTxs.length > 3 ? 'high' : 'medium',
        examples: highValueTxs.slice(0, 3).map((tx: any) => `₹${tx.amount} - ${tx.original_description}`),
        amount: highValueTxs.reduce((sum, tx: any) => sum + tx.amount, 0),
      })
    }

    // 4. Detect salary-day spikes
    const daySums: Record<number, number> = {}
    transactions.forEach((tx: any) => {
      const day = new Date(tx.transaction_date).getDate()
      daySums[day] = (daySums[day] || 0) + Math.abs(tx.amount)
    })
    const avgDaySpending = Object.values(daySums).reduce((a, b) => a + b) / Object.keys(daySums).length
    Object.entries(daySums).forEach(([day, amount]) => {
      if (amount > avgDaySpending * 1.5 && (parseInt(day) === 1 || parseInt(day) === 25 || parseInt(day) === 30)) {
        patterns.push({
          type: 'salary_day_spike',
          description: `High spending on day ${day} (likely salary day)`,
          severity: 'medium',
          examples: [`Increased spending on this day of month`],
          amount,
        })
      }
    })

    // 5. Detect weekend overspending
    let weekdaySpending = 0
    let weekendSpending = 0
    let weekdayCount = 0
    let weekendCount = 0
    transactions.forEach((tx: any) => {
      const dayOfWeek = new Date(tx.transaction_date).getDay()
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendSpending += Math.abs(tx.amount)
        weekendCount++
      } else {
        weekdaySpending += Math.abs(tx.amount)
        weekdayCount++
      }
    })

    const avgWeekdaySpending = weekdaySpending / Math.max(weekdayCount, 1)
    const avgWeekendSpending = weekendSpending / Math.max(weekendCount, 1)
    if (avgWeekendSpending > avgWeekdaySpending * 1.3) {
      patterns.push({
        type: 'weekend_overspending',
        description: 'Weekend spending is significantly higher than weekdays',
        severity: avgWeekendSpending > avgWeekdaySpending * 1.5 ? 'high' : 'medium',
        examples: ['Weekend entertainment and dining typically costs more'],
        amount: weekendSpending,
      })
    }

    return NextResponse.json(
      {
        patterns,
        summary: {
          totalTransactions: transactions.length,
          totalSpending,
          avgTransaction: (totalSpending / transactions.length).toFixed(2),
          patternsDetected: patterns.length,
        },
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error analyzing patterns:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
