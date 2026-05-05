import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all nudge feedback for the user
    const { data: feedbackData, error: feedbackError } = await supabase
      .from('nudge_feedback')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (feedbackError) throw feedbackError

    // Get related nudges
    const { data: nudges, error: nudgesError } = await supabase
      .from('nudges')
      .select('*')
      .eq('user_id', user.id)

    if (nudgesError) throw nudgesError

    // Calculate metrics
    const totalNudgesReceived = nudges?.length || 0
    const totalNudgesActedOn = feedbackData?.filter((f) => f.behavior_changed).length || 0
    const avgTimeToAction =
      feedbackData && feedbackData.length > 0
        ? feedbackData.reduce((sum, f) => sum + (f.days_to_action || 0), 0) /
          feedbackData.length
        : 0

    const totalEffectiveness =
      feedbackData && feedbackData.length > 0
        ? feedbackData.reduce((sum, f) => sum + (f.effectiveness_score || 0), 0) /
          feedbackData.length
        : 0

    const nudgeEffectiveness = (totalEffectiveness / 5) * 100

    // Get effectiveness over time (by week)
    const effectivenessOverTime = generateWeeklyTrends(feedbackData || [], totalNudgesReceived)

    // Get recent feedback
    const recentFeedback =
      feedbackData?.slice(0, 5).map((f) => {
        const nudge = nudges?.find((n) => n.id === f.nudge_id)
        return {
          nudgeTitle: nudge?.title || 'Unknown nudge',
          effectiveness: f.effectiveness_score || 0,
          behaviorChanged: f.behavior_changed || false,
          feedback: f.feedback_text || '',
          daysToAction: f.days_to_action || 0,
        }
      }) || []

    // Generate learning insights
    const learningInsights = generateLearningInsights(
      feedbackData || [],
      nudges || [],
      effectivenessOverTime
    )

    return NextResponse.json({
      nudgeEffectiveness,
      totalNudgesReceived,
      totalNudgesActedOn,
      avgTimeToAction: Math.round(avgTimeToAction),
      effectivenessOverTime,
      recentFeedback,
      learningInsights,
    })
  } catch (error) {
    console.error('Feedback API error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch feedback data',
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      nudgeId,
      effectivenessScore,
      behaviorChanged,
      daysToAction,
      feedbackText,
      followUpBehavior,
    } = body

    const { data, error } = await supabase
      .from('nudge_feedback')
      .insert({
        nudge_id: nudgeId,
        user_id: user.id,
        effectiveness_score: effectivenessScore,
        behavior_changed: behaviorChanged,
        days_to_action: daysToAction,
        feedback_text: feedbackText,
        follow_up_behavior: followUpBehavior,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Feedback POST error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to save feedback',
      },
      { status: 500 }
    )
  }
}

function generateWeeklyTrends(
  feedback: any[],
  totalNudges: number
): Array<{ week: string; effectiveness: number; actedOn: number }> {
  const weeks: Record<string, { scores: number[]; actedOn: number }> = {}

  feedback.forEach((f) => {
    const date = new Date(f.created_at)
    const week = `Week of ${(date.getMonth() + 1)}-${date.getDate()}`

    if (!weeks[week]) {
      weeks[week] = { scores: [], actedOn: 0 }
    }

    if (f.effectiveness_score) {
      weeks[week].scores.push(f.effectiveness_score)
    }

    if (f.behavior_changed) {
      weeks[week].actedOn++
    }
  })

  return Object.entries(weeks)
    .map(([week, data]) => ({
      week,
      effectiveness: data.scores.length > 0 ? (data.scores.reduce((a, b) => a + b) / data.scores.length / 5) * 100 : 0,
      actedOn: data.actedOn,
    }))
    .slice(-8)
}

function generateLearningInsights(feedback: any[], nudges: any[], trends: any[]): string[] {
  const insights: string[] = []

  // Check average effectiveness
  const avgEffectiveness =
    feedback.length > 0
      ? feedback.reduce((sum, f) => sum + (f.effectiveness_score || 0), 0) / feedback.length
      : 0

  if (avgEffectiveness >= 4) {
    insights.push('Your nudges are highly effective - the system is learning what works for you')
  } else if (avgEffectiveness >= 3) {
    insights.push('Nudge effectiveness is improving - continue providing feedback for better personalization')
  }

  // Check action rate
  const actionRate = feedback.filter((f) => f.behavior_changed).length / (feedback.length || 1)
  if (actionRate > 0.7) {
    insights.push('You act on nudges quickly and effectively - the system is optimizing for your behavior')
  }

  // Check trends
  if (trends.length > 1) {
    const recent = trends[trends.length - 1]?.effectiveness || 0
    const previous = trends[trends.length - 2]?.effectiveness || 0
    if (recent > previous) {
      insights.push('Your responsiveness to nudges is improving over time - keep up the progress!')
    }
  }

  // Check for behavioral improvements
  const improved = feedback.filter((f) => f.follow_up_behavior === 'improved').length
  if (improved > feedback.length * 0.5) {
    insights.push(`${improved} nudges led to lasting behavioral improvements`)
  }

  return insights.length > 0 ? insights : ['Keep providing feedback so the system can learn better']
}
