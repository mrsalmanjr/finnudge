import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AIService } from '@/lib/ai-service'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Use the centralized service for analysis
    const analysis = await AIService.getFullAnalysis(user.id)

    if (!analysis) {
      return NextResponse.json({
        period: 'No data',
        totalSpending: 0,
        spendingByCategory: {},
        recurringTransactions: [],
        anomalies: [],
        insights: [],
      })
    }

    return NextResponse.json(analysis)
  } catch (error) {
    console.error('Analysis error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to generate analysis',
      },
      { status: 500 }
    )
  }
}

