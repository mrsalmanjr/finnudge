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

    // Fetch user profile
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    // Fetch financial profile
    const { data: financialProfile, error: finError } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    // Fetch gamification stats
    const { data: gamificationStats, error: gamError } = await supabase
      .from('gamification_stats')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (userError || finError || gamError) {
      console.error('[v0] Profile fetch errors:', {
        userError,
        finError,
        gamError,
      })
      return NextResponse.json(
        { error: 'Failed to fetch profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      user: userProfile,
      financial: financialProfile,
      gamification: gamificationStats,
    })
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
      full_name,
      avatar_url,
      bio,
      phone,
      date_of_birth,
      country,
      preferred_language,
      currency,
    } = await request.json()

    const { data: updatedProfile, error } = await supabase
      .from('users')
      .update({
        full_name,
        avatar_url,
        bio,
        phone,
        date_of_birth,
        country,
        preferred_language,
        currency,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select()
      .single()

    if (error) {
      console.error('[v0] Profile update error:', error)
      return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      profile: updatedProfile,
    })
  } catch (error) {
    console.error('[v0] API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
