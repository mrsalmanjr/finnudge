import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateObject } from 'ai'
import { nvidiaModel } from '@/lib/ai'
import { z } from 'zod'

export async function POST(request: NextRequest) {
  const EnhancedNudgeSchema = z.object({
    nudges: z.array(
      z.object({
        title: z.string(),
        content: z.string(),
        nudgeType: z.enum([
          'spending_alert',
          'saving_opportunity',
          'investment_advice',
          'budget_insight',
          'debt_payoff',
          'goal_progress',
          'bias_awareness',
          'behavioral_nudge',
        ]),
        priorityLevel: z.enum(['low', 'medium', 'high']),
        category: z.string(),
        actionUrl: z.string().optional(),
        urgency: z.number().min(0).max(100),
        confidence: z.number().min(0).max(100),
        estimatedImpact: z.string(),
        personalizationReason: z.string(),
      })
    ),
  })

  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's recent transactions and analysis data
    const { data: transactions } = await supabase
      .from('extracted_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })
      .limit(100)

    const { data: profile } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    // Calculate spending summary
    const spendingByCat: Record<string, number> = {}
    const totalSpending = transactions?.reduce((sum, tx) => {
      if (tx.transaction_type === 'debit') {
        const amount = Number(tx.amount)
        const category = tx.category || 'other'
        spendingByCat[category] = (spendingByCat[category] || 0) + amount
        return sum + amount
      }
      return sum
    }, 0) || 0

    // Prepare context for nudge generation
    const financialContext = `
      User's Monthly Data:
      - Total Spending: $${totalSpending.toFixed(2)}
      - Income: $${profile?.monthly_income || 'Unknown'}
      - Debt: $${profile?.debt_amount || '0'}
      - Risk Tolerance: ${profile?.risk_tolerance || 'Unknown'}
      - Financial Goals: ${profile?.financial_goals?.join(', ') || 'Not set'}
      
      Spending by Category:
      ${Object.entries(spendingByCat)
        .map(([cat, amount]) => `- ${cat}: $${(amount as number).toFixed(2)}`)
        .join('\n')}
      
      Top Transactions:
      ${transactions
        ?.slice(0, 10)
        .map((tx) => `- ${tx.merchant_name}: $${Number(tx.amount).toFixed(2)} (${tx.category})`)
        .join('\n')}
    `

    // Generate enhanced nudges
    const { object: nudgeData } = await generateObject({
      model: nvidiaModel,
      schema: EnhancedNudgeSchema,
      prompt: `Generate 5-7 personalized, actionable financial nudges based on this user's spending data.

Each nudge should:
1. Be specific to their spending patterns
2. Have a clear, urgent reason
3. Include behavioral change insights
4. Estimate financial impact
5. Address multiple nudge types (mix of alerts, opportunities, bias-awareness)

Focus on:
- High-impact savings opportunities
- Recurring subscriptions that could be optimized
- Spending patterns that suggest cognitive biases
- Goals alignment
- Behavioral nudges that address the user's specific weaknesses

Financial Context:
${financialContext}

For each nudge:
- Title: Clear, action-oriented (5-8 words)
- Content: Specific, personalized explanation with numbers (2-3 sentences)
- nudgeType: Choose from spending_alert, saving_opportunity, investment_advice, budget_insight, debt_payoff, goal_progress, bias_awareness, behavioral_nudge
- priorityLevel: Based on financial impact and urgency
- category: The spending category it relates to
- urgency: 0-100 score of how urgent
- confidence: 0-100 confidence in the recommendation
- estimatedImpact: Monthly or annual savings/benefit
- personalizationReason: Why this specific user gets this nudge`,
    })

    // Store nudges in database
    const nudgesToStore = nudgeData.nudges.map((nudge) => ({
      user_id: user.id,
      nudge_type: nudge.nudgeType,
      title: nudge.title,
      content: nudge.content,
      priority_level: nudge.priorityLevel,
      category: nudge.category,
      action_url: nudge.actionUrl,
      impact_score: nudge.urgency / 100,
      relevance_score: nudge.confidence / 100,
      ai_generated: true,
      action_required: nudge.priorityLevel !== 'low',
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    }))

    const { data: insertedNudges, error: insertError } = await supabase
      .from('nudges')
      .insert(nudgesToStore)
      .select()

    if (insertError) throw insertError

    return NextResponse.json({
      success: true,
      nudgesGenerated: nudgeData.nudges.length,
      nudges: nudgeData.nudges.map((nudge, idx) => ({
        ...nudge,
        id: insertedNudges?.[idx]?.id,
      })),
    })
  } catch (error) {
    console.error('Enhanced nudge generation error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to generate nudges',
      },
      { status: 500 }
    )
  }
}


