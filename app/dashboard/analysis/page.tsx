import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AnalysisClient from './AnalysisClient'
import { AIService } from '@/lib/ai-service'

async function getAnalysisData(userId: string) {
  const supabase = await createClient()

  // Get recent transactions
  const { data: transactions } = await supabase
    .from('extracted_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .limit(100)

  if (!transactions || transactions.length === 0) {
    return null
  }

  // Calculate summary logic
  const spendingByCategory: Record<string, number> = {}
  let totalSpending = 0
  const merchantFrequency: Record<string, string[]> = {}

  transactions.forEach((tx) => {
    if (tx.transaction_type === 'debit') {
      const amount = Number(tx.amount)
      totalSpending += amount
      const category = tx.category || 'other'
      spendingByCategory[category] = (spendingByCategory[category] || 0) + amount

      if (tx.merchant_name) {
        if (!merchantFrequency[tx.merchant_name]) {
          merchantFrequency[tx.merchant_name] = []
        }
        merchantFrequency[tx.merchant_name].push(tx.transaction_date)
      }
    }
  })

  const recurringTransactions = Object.entries(merchantFrequency)
    .filter(([_, dates]) => dates.length >= 2)
    .map(([merchant, dates]) => {
      const txs = transactions.filter(t => t.merchant_name === merchant)
      const avgAmount = txs.reduce((a, b) => a + Number(b.amount), 0) / txs.length
      return {
        merchant,
        amount: avgAmount,
        frequency: `${dates.length} payments detected`
      }
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)

  // Fetch real AI insights
  const insights = await AIService.generateInsights(
    userId,
    totalSpending,
    spendingByCategory,
    recurringTransactions.length
  )

  const anomalies: any[] = []
  Object.entries(spendingByCategory).forEach(([cat, amount]) => {
    if (amount > totalSpending * 0.4 && totalSpending > 0) {
      anomalies.push({
        type: 'Concentrated Spending',
        description: `Your spending on ${cat} accounts for ${Math.round((amount / totalSpending) * 100)}% of your total outgoings.`,
        severity: 'medium'
      })
    }
  })

  return {
    period: 'Last 30 Days',
    totalSpending,
    spendingByCategory,
    recurringTransactions,
    anomalies,
    insights
  }
}

export default async function AnalysisEnginePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const initialData = await getAnalysisData(user.id)

  return <AnalysisClient initialData={initialData} />
}

