import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

interface FeedbackRequest {
  nudgeId: string
  feedbackType: 'accept' | 'ignore' | 'snooze' | 'helpful' | 'not_relevant'
  context?: {
    timeOfDay?: string
    spentAmount?: number
    category?: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: FeedbackRequest = await request.json()
    const { nudgeId, feedbackType, context } = body

    if (!nudgeId || !feedbackType) {
      return NextResponse.json(
        { error: 'Missing required fields: nudgeId, feedbackType' },
        { status: 400 }
      )
    }

    // Validate feedback type
    const validTypes = ['accept', 'ignore', 'snooze', 'helpful', 'not_relevant']
    if (!validTypes.includes(feedbackType)) {
      return NextResponse.json(
        { error: 'Invalid feedback type' },
        { status: 400 }
      )
    }

    // Insert feedback into database
    const { data: feedback, error: insertError } = await supabase
      .from('user_feedback')
      .insert({
        user_id: user.id,
        nudge_id: nudgeId,
        feedback_type: feedbackType,
        context_metadata: context || {},
      })
      .select()
      .single()

    if (insertError) {
      console.error('Error inserting feedback:', insertError)
      return NextResponse.json(
        { error: 'Failed to submit feedback' },
        { status: 500 }
      )
    }

    // Calculate effectiveness score based on feedback type
    let effectivenessScore = 0
    switch (feedbackType) {
      case 'accept':
        effectivenessScore = 5 // User accepted the nudge
        break
      case 'helpful':
        effectivenessScore = 4 // User found it helpful
        break
      case 'snooze':
        effectivenessScore = 2 // User wants to see it later
        break
      case 'ignore':
        effectivenessScore = 1 // User ignored it
        break
      case 'not_relevant':
        effectivenessScore = 0 // Not relevant to user
        break
    }

    // Update nudge_feedback table if needed for tracking effectiveness
    if (nudgeId) {
      const { error: feedbackUpdateError } = await supabase
        .from('nudge_feedback')
        .insert({
          nudge_id: nudgeId,
          user_id: user.id,
          effectiveness_score: effectivenessScore,
          behavior_changed: feedbackType === 'accept',
        })
        .select()
        .single()

      // Don't fail if nudge_feedback insert fails, it's just tracking
      if (feedbackUpdateError) {
        console.warn('Could not update nudge_feedback:', feedbackUpdateError)
      }
    }

    return NextResponse.json(
      {
        success: true,
        feedback,
        message: 'Feedback submitted successfully',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error in feedback submission:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve feedback statistics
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

    // Get feedback statistics
    const { data: feedback, error: queryError } = await supabase
      .from('user_feedback')
      .select('feedback_type, COUNT(*) as count')
      .eq('user_id', user.id)
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .group('feedback_type')

    if (queryError) {
      return NextResponse.json(
        { error: 'Failed to retrieve feedback statistics' },
        { status: 500 }
      )
    }

    // Calculate metrics
    const stats = {
      total: 0,
      byType: {} as Record<string, number>,
      acceptanceRate: 0,
      helpfulRate: 0,
    }

    feedback?.forEach((item: any) => {
      stats.total += item.count
      stats.byType[item.feedback_type] = item.count
    })

    if (stats.total > 0) {
      stats.acceptanceRate = ((stats.byType.accept || 0) / stats.total) * 100
      stats.helpfulRate = ((stats.byType.helpful || 0) / stats.total) * 100
    }

    return NextResponse.json(stats, { status: 200 })
  } catch (error) {
    console.error('Error retrieving feedback stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
