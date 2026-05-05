import { createClient } from '@/lib/supabase/server'
import { unstable_cache } from 'next/cache'

export interface HealthScoreResult {
  score: number
  breakdown: {
    savingsRate: number
    expenseStability: number
    debtToIncome: number
    goalProgress: number
  }
  recommendations: string[]
  status: 'excellent' | 'good' | 'fair' | 'poor'
}

export async function calculateHealthScore(userId: string): Promise<HealthScoreResult> {
  // Use a separate function for the cached calculation
  const getCachedData = unstable_cache(
    async (uid: string) => {
      // Use a "service-like" client or just avoid cookies here if we have uid
      // For simplicity, we can fetch the data outside and pass it in, 
      // but since we want to cache the calculation result based on the data...
      
      const supabase = await createClient() // Wait, if I call it here it still fails.
      
      // Correct approach: Fetch data outside, then cache the computation.
      // But fetching data is also part of what we want to cache.
      // So we use a "service role" or just a non-cookie client.
      return { uid } // Placeholder for now to see logic
    },
    ['health-score'],
    { revalidate: 1800 }
  )

  // ACTUAL FIX:
  // 1. Fetch data outside the cache
  const supabase = await createClient()
  const { data: profile } = await supabase.from('financial_profiles').select('*').eq('user_id', userId).single()
  const { data: transactions } = await supabase.from('extracted_transactions').select('*').eq('user_id', userId).limit(200)

  // 2. Cache the computation result
  return unstable_cache(
    async (p: any, t: any[]) => {
      // 2. Calculate Savings Rate (30% weight)
      const income = p?.monthly_income || 0
      const expenses = t?.filter(tx => tx.transaction_type === 'debit')
        .reduce((sum, tx) => sum + Number(tx.amount), 0) || 0
      
      const savingsRate = income > 0 ? Math.max(0, (income - expenses) / income) : 0
      const savingsScore = Math.min(100, savingsRate * 200)

      // 3. Calculate Expense Stability (20% weight)
      const essentialCategories = ['groceries', 'utilities', 'rent', 'transport', 'insurance']
      const essentialSpending = t?.filter(tx => 
        tx.transaction_type === 'debit' && essentialCategories.includes(tx.category?.toLowerCase() || '')
      ).reduce((sum, tx) => sum + Number(tx.amount), 0) || 0
      
      const stabilityScore = expenses > 0 ? (essentialSpending / expenses) * 100 : 50

      const debt = p?.debt_amount || 0
      const dti = income > 0 ? (debt / (income * 12)) : 0
      const debtScore = Math.max(0, 100 - (dti * 100)) 

      const goalsCount = p?.financial_goals?.length || 0
      const goalScore = goalsCount > 0 ? Math.min(100, goalsCount * 25) : 0

      const totalScore = Math.round((savingsScore * 0.3) + (stabilityScore * 0.2) + (debtScore * 0.25) + (goalScore * 0.25))

      const recommendations: string[] = []
      if (savingsRate < 0.2) recommendations.push('Try to increase your savings rate to at least 20%')
      if (dti > 0.4) recommendations.push('Your debt-to-income ratio is high.')
      if (stabilityScore < 40) recommendations.push('High discretionary spending detected.')

      let status: HealthScoreResult['status'] = 'poor'
      if (totalScore >= 80) status = 'excellent'
      else if (totalScore >= 60) status = 'good'
      else if (totalScore >= 40) status = 'fair'

      return {
        score: totalScore,
        breakdown: {
          savingsRate: Math.round(savingsScore),
          expenseStability: Math.round(stabilityScore),
          debtToIncome: Math.round(debtScore),
          goalProgress: Math.round(goalScore)
        },
        recommendations,
        status
      }
    },
    ['health-calc', userId],
    { revalidate: 1800, tags: [`health-${userId}`] }
  )(profile, transactions || [])
}
