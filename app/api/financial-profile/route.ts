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

    const { data: profile, error } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('[v0] Fetch profile error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch financial profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({ profile })
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const {
      risk_tolerance,
      financial_goals,
      monthly_income,
      monthly_expenses,
      debt_amount,
      emergency_fund_status,
      investment_experience,
      preferred_budget_method,
    } = await request.json()

    const { data: profile, error } = await supabase
      .from('financial_profiles')
      .update({
        risk_tolerance: risk_tolerance || undefined,
        financial_goals: financial_goals || undefined,
        monthly_income: monthly_income ? parseFloat(monthly_income) : undefined,
        monthly_expenses: monthly_expenses ? parseFloat(monthly_expenses) : undefined,
        debt_amount: debt_amount ? parseFloat(debt_amount) : undefined,
        emergency_fund_status: emergency_fund_status || undefined,
        investment_experience: investment_experience || undefined,
        preferred_budget_method: preferred_budget_method || undefined,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('[v0] Update profile error:', error)
      return NextResponse.json(
        { error: 'Failed to update financial profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      profile,
    })
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
