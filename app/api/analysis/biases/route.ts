import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateObject } from 'ai'
import { nvidiaModel } from '@/lib/ai'
import { z } from 'zod'

export async function GET(request: NextRequest) {
  const BiasSchema = z.object({
    detectedBiases: z.array(
      z.object({
        biasType: z.string(),
        description: z.string(),
        severity: z.enum(['low', 'medium', 'high']),
        confidence: z.number(),
        examples: z.array(z.string()),
        impact: z.string(),
        recommendation: z.string(),
      })
    ),
    overallRiskScore: z.number(),
    behavioralPatterns: z.array(z.string()),
  })

  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get recent transactions
    const { data: transactions, error: txError } = await supabase
      .from('extracted_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })
      .limit(150)

    if (txError) throw txError

    if (!transactions || transactions.length === 0) {
      return NextResponse.json({
        detectedBiases: [],
        overallRiskScore: 0,
        behavioralPatterns: [],
      })
    }

    // Prepare transaction summary for bias detection
    const transactionSummary = transactions
      .map((tx) => {
        const date = new Date(tx.transaction_date).toLocaleDateString()
        return `${date}: ${tx.merchant_name} - $${Number(tx.amount).toFixed(2)} (${tx.category})`
      })
      .join('\n')

    // Use AI to detect biases
    const { object: biasData } = await generateObject({
      model: nvidiaModel,
      schema: BiasSchema,
      prompt: `Analyze this spending data for behavioral finance biases. Look for patterns like:
      - Impulse buying (unplanned purchases, quick succession of buys)
      - Present bias (short-term gratification over long-term goals)
      - Lifestyle inflation (increased spending as income rises)
      - Status quo bias (maintaining spending patterns without optimization)
      - Anchoring bias (basing decisions on first number seen)
      - Loss aversion (excessive spending to "treat" oneself)

      For each bias found:
      1. Explain what it means in behavioral finance
      2. Rate severity (low/medium/high) with confidence 0-1
      3. Provide 2-3 specific examples from the transaction data
      4. Explain the financial impact
      5. Suggest specific behavioral changes

      Provide overall risk score 0-100.

      Transaction data:
      ${transactionSummary}`,
    })

    return NextResponse.json(biasData)
  } catch (error) {
    console.error('Bias detection error:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to detect biases',
      },
      { status: 500 }
    )
  }
}
