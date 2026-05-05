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

    // Fetch active nudges
    const { data: nudges, error } = await supabase
      .from('nudges')
      .select('*')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      .order('priority_level', { ascending: false })
      .order('generated_at', { ascending: false })

    if (error) {
      console.error('[v0] Nudge fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch nudges' },
        { status: 500 }
      )
    }

    return NextResponse.json({ nudges })
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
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

    const { nudgeId, interactionType, feedbackScore } = await request.json()

    // Validate input
    if (
      !nudgeId ||
      !interactionType ||
      !['viewed', 'clicked', 'dismissed', 'acted_on', 'shared'].includes(
        interactionType
      )
    ) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    }

    // Record interaction
    const { data: interaction, error: interactionError } = await supabase
      .from('nudge_interactions')
      .insert({
        nudge_id: nudgeId,
        user_id: user.id,
        interaction_type: interactionType,
        feedback_score: feedbackScore || null,
      })
      .select()

    if (interactionError) {
      console.error('[v0] Interaction save error:', interactionError)
      return NextResponse.json(
        { error: 'Failed to save interaction' },
        { status: 500 }
      )
    }

    // Update gamification points if nudge was acted on
    if (interactionType === 'acted_on') {
      const { data: gamification } = await supabase
        .from('gamification_stats')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (gamification) {
        const newPoints = gamification.total_points + 50
        const newNudgesActedOn = gamification.total_nudges_acted_on + 1

        await supabase
          .from('gamification_stats')
          .update({
            total_points: newPoints,
            total_nudges_acted_on: newNudgesActedOn,
            last_activity_date: new Date().toISOString().split('T')[0],
          })
          .eq('user_id', user.id)
      }
    }

    return NextResponse.json({
      success: true,
      interaction,
    })
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
