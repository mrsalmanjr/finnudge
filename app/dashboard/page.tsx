import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'
import { calculateHealthScore } from '@/lib/services/health-score'
import { AIService } from '@/lib/ai-service'

async function getDashboardData(userId: string) {
  const supabase = await createClient()

  // Parallel data fetching on the server
  const [nudgesRes, healthScore, biasData] = await Promise.all([
    supabase.from('nudges').select('*').eq('user_id', userId).limit(5),
    calculateHealthScore(userId),
    AIService.detectBiases(userId)
  ])

  // Get transactions for summary and breakdown
  const { data: transactions } = await supabase
    .from('extracted_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .limit(200)

  // Calculate summary logic
  let totalIncome = 0
  let totalExpense = 0
  const categoryMap: Record<string, number> = {}

  transactions?.forEach(tx => {
    const amount = Number(tx.amount)
    if (tx.transaction_type === 'credit') {
      totalIncome += amount
    } else {
      totalExpense += amount
      const cat = tx.category || 'other'
      categoryMap[cat] = (categoryMap[cat] || 0) + amount
    }
  })

  const categoryBreakdown = Object.entries(categoryMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)

  return {
    spending_summary: {
      total_income: totalIncome,
      total_expense: totalExpense,
      savings_amount: totalIncome - totalExpense,
      savings_percentage: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0
    },
    category_breakdown: categoryBreakdown,
    patterns: biasData?.behavioralPatterns?.map(p => ({ description: p })) || [],
    biases: biasData?.detectedBiases?.map(b => ({ name: b.biasType, recommendation: b.recommendation })) || [],
    nudges: nudgesRes.data || [],
    healthScore
  }
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const data = await getDashboardData(user.id)

  return <DashboardClient data={data} user={user} />
}


