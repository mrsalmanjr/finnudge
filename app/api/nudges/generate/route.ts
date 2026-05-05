'use server'

import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const OPENAI_API_KEY = process.env.OPENAI_API_KEY

export async function POST(request: NextRequest) {
  try {
    if (!OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    const supabase = await createClient()
    
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch user's financial data
    const { data: profile } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    const { data: transactions } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })
      .limit(30)

    const { data: gamification } = await supabase
      .from('gamification_stats')
      .select('*')
      .eq('user_id', user.id)
      .single()

    // Calculate spending insights
    const totalSpending = transactions?.reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0
    const avgTransaction = transactions?.length ? totalSpending / transactions.length : 0
    const categoryBreakdown = transactions?.reduce((acc: any, t) => {
      acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount)
      return acc
    }, {}) || {}

    const topCategory = Object.entries(categoryBreakdown).sort(
      ([, a]: any, [, b]: any) => b - a
    )[0]

    // Create prompt for OpenAI
    const systemPrompt = `You are a friendly and encouraging financial advisor for a personal finance app. 
Your job is to generate personalized, actionable financial nudges based on user data. 
Nudges should be:
- Positive and non-judgmental
- Specific and actionable
- Concise (max 100 words)
- Focused on one clear action
- Aligned with the user's financial goals and risk tolerance

Return ONLY valid JSON in this exact format (no other text):
{
  "nudges": [
    {
      "type": "spending_alert" | "saving_opportunity" | "investment_advice" | "budget_insight" | "debt_payoff" | "goal_progress",
      "title": "Short title (5-10 words)",
      "content": "Detailed nudge message",
      "priority": "low" | "medium" | "high",
      "action_url": "/dashboard/transactions or /dashboard/goals or null"
    }
  ]
}`

    const userDataPrompt = `User Financial Data:
- Risk Tolerance: ${profile?.risk_tolerance || 'moderate'}
- Financial Goals: ${profile?.financial_goals?.join(', ') || 'None set'}
- Monthly Income: $${profile?.monthly_income || 'Unknown'}
- Monthly Expenses: $${profile?.monthly_expenses || 'Unknown'}
- Emergency Fund Status: ${profile?.emergency_fund_status || 'Not started'}
- Investment Experience: ${profile?.investment_experience || 'Beginner'}
- Current Points: ${gamification?.total_points || 0}
- Current Streak: ${gamification?.current_streak || 0} days

Recent Transactions (Last 30):
- Total Spending: $${totalSpending.toFixed(2)}
- Average Transaction: $${avgTransaction.toFixed(2)}
- Top Spending Category: ${topCategory?.[0] || 'Unknown'} ($${(topCategory?.[1] || 0).toFixed(2)})
- Transaction Count: ${transactions?.length || 0}

Transaction Categories Breakdown:
${Object.entries(categoryBreakdown)
  .map(([cat, amount]: [string, any]) => `- ${cat}: $${amount.toFixed(2)}`)
  .join('\n')}

Generate 2-3 personalized nudges based on this data.`

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userDataPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('[v0] OpenAI API error:', error)
      return NextResponse.json(
        { error: 'Failed to generate nudges' },
        { status: 500 }
      )
    }

    const data = await response.json()
    const content = data.choices[0].message.content

    // Parse AI response
    let nudgesData
    try {
      nudgesData = JSON.parse(content)
    } catch {
      console.error('[v0] Failed to parse AI response:', content)
      return NextResponse.json(
        { error: 'Invalid AI response format' },
        { status: 500 }
      )
    }

    // Insert nudges into database
    const insertNudges = nudgesData.nudges.map((nudge: any) => ({
      user_id: user.id,
      nudge_type: nudge.type,
      title: nudge.title,
      content: nudge.content,
      priority_level: nudge.priority,
      action_url: nudge.action_url,
      ai_generated: true,
      generated_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    }))

    const { data: insertedNudges, error: insertError } = await supabase
      .from('nudges')
      .insert(insertNudges)
      .select()

    if (insertError) {
      console.error('[v0] Database insert error:', insertError)
      return NextResponse.json(
        { error: 'Failed to save nudges' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      nudges: insertedNudges,
    })
  } catch (error) {
    console.error('[v0] Nudge generation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
