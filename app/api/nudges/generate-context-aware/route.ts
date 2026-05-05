import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { generateText } from 'ai'
import { openai } from '@ai-sdk/openai'

interface ContextData {
  spendingToday: number
  dayOfWeek: number
  hourOfDay: number
  dailyBudget: number
  feedback: any[]
  patterns: any[]
  biases: any[]
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch user context
    const today = new Date().toISOString().split('T')[0]
    const [{ data: todayTxs }, { data: feedback }, { data: goals }] = await Promise.all([
      supabase
        .from('extracted_transactions')
        .select('amount')
        .eq('user_id', user.id)
        .eq('transaction_date', today),
      supabase.from('user_feedback').select('*').eq('user_id', user.id).limit(10),
      supabase.from('user_goals').select('*').eq('user_id', user.id).eq('status', 'active'),
    ])

    const spendingToday = (todayTxs || []).reduce((sum: number, tx: any) => sum + tx.amount, 0)
    const now = new Date()
    const dayOfWeek = now.getDay()
    const hourOfDay = now.getHours()

    // Calculate daily budget
    const dailyBudget = goals?.length > 0 ? (goals[0].target_amount / 30) : 500

    // Get patterns and biases for context
    const patternsRes = await fetch('http://localhost:3000/api/analysis/patterns', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => ({ json: async () => ({ patterns: [] }) }))

    const patterns = await patternsRes.json()

    const biasesRes = await fetch('http://localhost:3000/api/analysis/cognitive-biases', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => ({ json: async () => ({ biases: [] }) }))

    const biases = await biasesRes.json()

    // Determine nudge type based on context
    let nudgeType = 'general'
    let urgency = 'low'
    let confidence = 0.7

    if (spendingToday > dailyBudget * 1.5) {
      nudgeType = 'overspending'
      urgency = 'high'
      confidence = 0.95
    } else if (dayOfWeek === 5 || dayOfWeek === 6) {
      // Weekend
      nudgeType = 'weekend_spending'
      urgency = 'medium'
      confidence = 0.8
    } else if (hourOfDay >= 22 || hourOfDay <= 2) {
      // Late night
      nudgeType = 'late_night_impulse'
      urgency = 'high'
      confidence = 0.9
    } else if (patterns.patterns?.length > 0) {
      nudgeType = 'pattern_awareness'
      urgency = 'medium'
      confidence = 0.75
    }

    // Generate personalized message using AI
    const contextInfo = `
User Context:
- Spending today: ₹${spendingToday.toFixed(0)}
- Daily budget: ₹${dailyBudget.toFixed(0)}
- Day: ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek]}
- Hour: ${hourOfDay}:00
- Recent patterns: ${patterns.patterns?.slice(0, 2).map((p: any) => p.description).join('; ') || 'None'}
- Behavioral biases: ${biases.biases?.slice(0, 2).map((b: any) => b.name).join(', ') || 'None'}
- User feedback history: ${feedback?.map((f: any) => f.feedback_type).join(', ') || 'None'}

Generate a short, personalized nudge (max 150 chars) that:
1. Addresses current spending context
2. References identified behavioral patterns if any
3. Uses specific numbers from the user's data
4. Is encouraging but honest
5. Feels like personalized advice from a financial coach, not generic
    `

    let message = 'Review your spending today and consider your daily budget.'

    try {
      const response = await generateText({
        model: openai('gpt-4-turbo-preview'),
        prompt: contextInfo,
        maxTokens: 100,
        temperature: 0.7,
      })

      if (response.text) {
        message = response.text.substring(0, 150)
      }
    } catch (aiError) {
      console.warn('AI generation failed, using default message')
    }

    // Calculate effectiveness based on user feedback patterns
    let effectiveness = confidence
    if (feedback?.length > 0) {
      const acceptedCount = feedback.filter((f: any) => f.feedback_type === 'accept').length
      const helpfulCount = feedback.filter((f: any) => f.feedback_type === 'helpful').length
      const acceptanceRate = acceptedCount / feedback.length
      effectiveness = Math.min(confidence * (1 + acceptanceRate * 0.3), 0.99)
    }

    return NextResponse.json(
      {
        nudge: {
          title: `${nudgeType.replace(/_/g, ' ').charAt(0).toUpperCase()}${nudgeType.replace(/_/g, ' ').slice(1)}`,
          content: message,
          nudge_type: nudgeType,
          urgency,
          confidence_score: (confidence * 100).toFixed(0),
          effectiveness_score: (effectiveness * 100).toFixed(0),
          context: {
            spendingToday,
            dailyBudget,
            dayOfWeek,
            hourOfDay,
          },
        },
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error generating context-aware nudge:', error)
    return NextResponse.json(
      {
        nudge: {
          title: 'Financial Check-in',
          content: 'Take a moment to review your spending and goals.',
          nudge_type: 'general',
          urgency: 'low',
          confidence_score: '60',
          effectiveness_score: '65',
        },
      },
      { status: 200 }
    )
  }
}
