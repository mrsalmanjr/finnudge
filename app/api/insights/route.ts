'use server'

import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch financial profile
    const { data: profile } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    // Fetch transactions for current month
    const today = new Date()
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .split('T')[0]

    const { data: monthlyTransactions } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('transaction_date', monthStart)

    // Fetch transactions for last 3 months
    const threeMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 3, 1)
      .toISOString()
      .split('T')[0]

    const { data: threeMonthTransactions } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('transaction_date', threeMonthsAgo)

    // Calculate insights
    const monthlySpending = monthlyTransactions?.reduce(
      (sum, t) => sum + parseFloat(t.amount),
      0
    ) || 0

    const categoryBreakdown = monthlyTransactions?.reduce((acc: any, t) => {
      acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount)
      return acc
    }, {}) || {}

    const topCategory = Object.entries(categoryBreakdown).sort(
      ([, a]: any, [, b]: any) => b - a
    )[0]

    const avgMonthlySpending = threeMonthTransactions?.length
      ? threeMonthTransactions.reduce((sum, t) => sum + parseFloat(t.amount), 0) /
        3
      : 0

    const savingsRate = profile?.monthly_income
      ? ((profile.monthly_income - monthlySpending) / profile.monthly_income) * 100
      : 0

    const budgetRemaining = profile?.monthly_income
      ? Math.max(0, profile.monthly_income - monthlySpending)
      : null

    // Fetch recent nudges
    const { data: recentNudges } = await supabase
      .from('nudges')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)

    // Count acted nudges this month
    const { data: actedNudges, count: actedCount } = await supabase
      .from('nudge_interactions')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('interaction_type', 'acted_on')
      .gte('timestamp', monthStart)

    return NextResponse.json({
      monthly: {
        spending: parseFloat(monthlySpending.toFixed(2)),
        income: profile?.monthly_income || null,
        budgetRemaining: budgetRemaining ? parseFloat(budgetRemaining.toFixed(2)) : null,
        savingsRate: parseFloat(savingsRate.toFixed(2)),
        transactionCount: monthlyTransactions?.length || 0,
      },
      trends: {
        avgMonthlySpending: parseFloat(avgMonthlySpending.toFixed(2)),
        topCategory: topCategory?.[0],
        topCategoryAmount: topCategory ? parseFloat((topCategory[1] as number).toFixed(2)) : null,
      },
      categories: Object.fromEntries(
        Object.entries(categoryBreakdown).map(([cat, amount]: [string, any]) => [
          cat,
          parseFloat((amount as number).toFixed(2)),
        ])
      ),
      nudges: {
        recent: recentNudges || [],
        actedOnThisMonth: actedCount || 0,
      },
      goals: {
        financial: profile?.financial_goals || [],
        riskTolerance: profile?.risk_tolerance,
        emergencyFundStatus: profile?.emergency_fund_status,
      },
    })
  } catch (error) {
    console.error('[v0] Insights API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
