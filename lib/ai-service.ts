import { generateObject, generateText } from 'ai'
import { nvidiaModel } from './ai'
import { z } from 'zod'
import { createClient } from './supabase/server'
import { revalidateTag } from 'next/cache'

/**
 * Service to handle all AI-driven financial analysis
 */
export const AIService = {
  /**
   * Generate a comprehensive behavioral analysis including biases, insights, and nudges in ONE AI call.
   * This is much faster than running them sequentially or even in parallel.
   */
  generateComprehensiveAnalysis: async (userId: string, transactions: any[]) => {
    if (!transactions || transactions.length === 0) return null

    const supabase = await createClient()
    const { data: profile } = await supabase
      .from('financial_profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    const spendingByCat: Record<string, number> = {}
    const totalSpending = transactions.reduce((sum, tx) => {
      if (tx.transaction_type === 'debit') {
        const amount = Number(tx.amount)
        spendingByCat[tx.category || 'other'] = (spendingByCat[tx.category || 'other'] || 0) + amount
        return sum + amount
      }
      return sum
    }, 0)

    const context = `
      User Profile: ${JSON.stringify(profile)}
      Total Spending: $${totalSpending.toFixed(2)}
      Categories: ${JSON.stringify(spendingByCat)}
      Transactions: ${transactions.map(t => `${t.transaction_date}: ${t.merchant_name} - $${t.amount} (${t.category})`).join('\n').substring(0, 5000)}
    `

    const ComprehensiveSchema = z.object({
      biases: z.object({
        detectedBiases: z.array(z.object({
          biasType: z.string(),
          description: z.string(),
          severity: z.enum(['low', 'medium', 'high']),
          confidence: z.number(),
          impact: z.string(),
          recommendation: z.string(),
        })),
        specificDetections: z.object({
          impulseSpending: z.object({ detected: z.boolean(), score: z.number(), evidence: z.string() }),
          presentBias: z.object({ detected: z.boolean(), score: z.number(), evidence: z.string() }),
          lifestyleInflation: z.object({ detected: z.boolean(), score: z.number(), evidence: z.string() }),
        })
      }),
      insights: z.array(z.string()),
      nudges: z.array(z.object({
        title: z.string(),
        content: z.string(),
        nudgeType: z.string(),
        priorityLevel: z.enum(['low', 'medium', 'high']),
        urgency: z.number()
      }))
    })

    const { object } = await generateObject({
      model: nvidiaModel,
      schema: ComprehensiveSchema,
      prompt: `Perform a deep behavioral financial analysis on this user's data.
      
      Context:
      ${context}
      
      Tasks:
      1. Detect behavioral biases (Impulse Spending, Present Bias, Lifestyle Inflation, etc.).
      2. Generate 3 high-impact behavioral insights.
      3. Create 3-5 personalized nudges for immediate action.
      
      Be specific, evidence-based, and actionable.`,
    })

    // Save nudges to database in the background (fire and forget for response speed)
    const nudgesToStore = object.nudges.map((nudge) => ({
      user_id: userId,
      nudge_type: nudge.nudgeType,
      title: nudge.title,
      content: nudge.content,
      priority_level: nudge.priorityLevel,
      impact_score: nudge.urgency / 100,
      ai_generated: true,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }))

    // Save nudges to database
    const { error } = await supabase.from('nudges').insert(nudgesToStore)
    if (error) {
      console.error('Error saving consolidated nudges:', error)
    } else {
      revalidateTag(`nudges-${userId}`)
    }

    return {
      period: `Last ${transactions.length} transactions`,
      totalSpending,
      spendingByCategory: spendingByCat,
      recurringTransactions: [],
      anomalies: object.biases.detectedBiases.map(b => ({
        type: b.biasType,
        description: b.description,
        severity: b.severity
      })),
      insights: object.insights,
      biases: object.biases,
      nudges: object.nudges
    }
  },

  /**
   * Compatibility methods - now using the consolidated logic
   */
  detectBiases: async (userId: string, transactions?: any[]) => {
    const analysis = await AIService.generateComprehensiveAnalysis(userId, transactions || [])
    return analysis?.biases || null
  },

  generateInsights: async (transactions: any[], spendingByCat: Record<string, number>) => {
    // This is less efficient but kept for compatibility. 
    // New code should use generateComprehensiveAnalysis.
    const { text } = await generateText({
      model: nvidiaModel,
      prompt: `Generate 3 insights for: ${JSON.stringify(spendingByCat)}`,
    })
    return text.split('\n').filter(l => l.trim().length > 0).slice(0, 3)
  },

  generateNudges: async (userId: string, transactions: any[]) => {
    const analysis = await AIService.generateComprehensiveAnalysis(userId, transactions)
    return analysis?.nudges || []
  },

  getFullAnalysis: async (userId: string) => {
    const supabase = await createClient()
    const { data: transactions } = await supabase
      .from('extracted_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .limit(100)

    return AIService.generateComprehensiveAnalysis(userId, transactions || [])
  }
}
