import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

interface BiasDetection {
  biasType: string
  name: string
  description: string
  severity: 'low' | 'medium' | 'high'
  evidenceCount: number
  examples: string[]
  recommendation: string
}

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

    // Fetch last 90 days of transactions
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

    const { data: transactions, error: txError } = await supabase
      .from('extracted_transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('transaction_date', ninetyDaysAgo.toISOString().split('T')[0])
      .order('transaction_date', { ascending: false })

    if (txError || !transactions || transactions.length === 0) {
      return NextResponse.json({ biases: [], message: 'Not enough data to detect biases' }, { status: 200 })
    }

    const biases: BiasDetection[] = []

    // 1. Impulse Buying - Late night shopping, frequent small purchases
    const lateNightTxs = transactions.filter((tx: any) => {
      const date = new Date(tx.transaction_date)
      const hour = date.getHours()
      return hour >= 22 || hour <= 6
    })

    const foodDeliveryTxs = transactions.filter(
      (tx: any) =>
        tx.merchant_name?.toLowerCase().includes('zomato') ||
        tx.merchant_name?.toLowerCase().includes('swiggy') ||
        tx.merchant_name?.toLowerCase().includes('uber eats') ||
        tx.merchant_name?.toLowerCase().includes('food')
    )

    if (foodDeliveryTxs.length > 4 || lateNightTxs.length > 5) {
      biases.push({
        biasType: 'impulse_buying',
        name: 'Impulse Buying',
        description: 'You tend to make spontaneous purchases, especially late at night or for food delivery',
        severity: foodDeliveryTxs.length > 8 ? 'high' : 'medium',
        evidenceCount: foodDeliveryTxs.length + lateNightTxs.length,
        examples: foodDeliveryTxs
          .slice(0, 2)
          .map((tx: any) => `${tx.merchant_name} - ₹${tx.amount}`)
          .concat(lateNightTxs.slice(0, 1).map((tx: any) => `Late night: ${tx.original_description} - ₹${tx.amount}`)),
        recommendation: 'Wait 24 hours before making non-essential purchases. Set up spending limits for delivery apps.',
      })
    }

    // 2. Present Bias - Entertainment before essentials
    const entertainmentTxs = transactions.filter(
      (tx: any) =>
        tx.category === 'Entertainment' ||
        tx.merchant_name?.toLowerCase().includes('movie') ||
        tx.merchant_name?.toLowerCase().includes('game') ||
        tx.merchant_name?.toLowerCase().includes('music')
    )

    const essentialTxs = transactions.filter((tx: any) => tx.category === 'Bills' || tx.category === 'Utilities')

    if (entertainmentTxs.length > essentialTxs.length * 1.5) {
      const entertainmentTotal = entertainmentTxs.reduce((sum, tx: any) => sum + tx.amount, 0)
      biases.push({
        biasType: 'present_bias',
        name: 'Present Bias',
        description: 'You prioritize immediate gratification through entertainment over financial obligations',
        severity: entertainmentTotal > 5000 ? 'high' : 'medium',
        evidenceCount: entertainmentTxs.length,
        examples: entertainmentTxs.slice(0, 3).map((tx: any) => `${tx.original_description} - ₹${tx.amount}`),
        recommendation: 'Budget for entertainment AFTER bills are paid. Set reminders for bill due dates.',
      })
    }

    // 3. Lifestyle Inflation - Increased spending after salary
    const salaryDates = [1, 5, 10, 15, 25, 30]
    const spendingAfterSalary = transactions.filter((tx: any) => {
      const day = new Date(tx.transaction_date).getDate()
      return salaryDates.some((sd) => Math.abs(day - sd) <= 3)
    })

    if (spendingAfterSalary.length > transactions.length * 0.4) {
      const spendingTotal = spendingAfterSalary.reduce((sum, tx: any) => sum + tx.amount, 0)
      biases.push({
        biasType: 'lifestyle_inflation',
        name: 'Lifestyle Inflation',
        description: 'Your spending increases immediately after receiving salary, reducing savings',
        severity: spendingTotal > transactions.reduce((sum, tx: any) => sum + tx.amount, 0) * 0.5 ? 'high' : 'medium',
        evidenceCount: spendingAfterSalary.length,
        examples: spendingAfterSalary.slice(0, 3).map((tx: any) => `${tx.original_description} - ₹${tx.amount}`),
        recommendation: 'Automate savings by transferring money to savings account on salary day before spending.',
      })
    }

    // 4. Status Quo Bias - Continued subscriptions
    const subscriptionTxs = transactions.filter(
      (tx: any) =>
        tx.category === 'Subscriptions' ||
        tx.merchant_name?.toLowerCase().includes('netflix') ||
        tx.merchant_name?.toLowerCase().includes('amazon') ||
        tx.merchant_name?.toLowerCase().includes('spotify') ||
        tx.merchant_name?.toLowerCase().includes('gym')
    )

    if (subscriptionTxs.length > 3) {
      biases.push({
        biasType: 'status_quo_bias',
        name: 'Status Quo Bias',
        description: 'You have multiple recurring subscriptions that you may not actively use',
        severity: subscriptionTxs.length > 6 ? 'high' : 'medium',
        evidenceCount: subscriptionTxs.length,
        examples: subscriptionTxs.slice(0, 3).map((tx: any) => `${tx.merchant_name} - ₹${tx.amount}`),
        recommendation: 'Review all subscriptions monthly. Cancel unused services. Keep only 2-3 essential subscriptions.',
      })
    }

    // 5. Loss Aversion - Avoiding investments/savings
    const savingsAmount = transactions
      .filter((tx: any) => tx.category === 'Investments' || tx.category === 'Savings')
      .reduce((sum, tx: any) => sum + tx.amount, 0)

    const totalSpending = transactions.reduce((sum, tx: any) => sum + Math.abs(tx.amount), 0)

    if (savingsAmount < totalSpending * 0.1) {
      biases.push({
        biasType: 'loss_aversion',
        name: 'Loss Aversion',
        description: 'You are hesitant to invest or save, preferring to keep money in current spending',
        severity: 'high',
        evidenceCount: 1,
        examples: [`Savings/Investments: ₹${savingsAmount} (${((savingsAmount / totalSpending) * 100).toFixed(1)}% of spending)`],
        recommendation: 'Start with small, automatic investments. Begin with ₹500/month in a safe fund.',
      })
    }

    // 6. Anchoring Bias - First expensive purchase sets expectations
    const expensiveItems = transactions
      .filter((tx: any) => Math.abs(tx.amount) > 10000)
      .sort((a: any, b: any) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime())

    if (expensiveItems.length > 0) {
      const firstExpensive = expensiveItems[expensiveItems.length - 1]
      const followUpItems = transactions.filter(
        (tx: any) =>
          tx.category === firstExpensive.category &&
          new Date(tx.transaction_date) > new Date(firstExpensive.transaction_date)
      )

      if (followUpItems.length > 2) {
        biases.push({
          biasType: 'anchoring_bias',
          name: 'Anchoring Bias',
          description: 'An expensive purchase seems to have influenced your expectations for similar purchases',
          severity: 'medium',
          evidenceCount: followUpItems.length,
          examples: [
            `Initial purchase: ${firstExpensive.original_description} - ₹${firstExpensive.amount}`,
            ...followUpItems.slice(0, 2).map((tx: any) => `${tx.original_description} - ₹${tx.amount}`),
          ],
          recommendation: 'Research average prices before major purchases to avoid anchoring to initial quotes.',
        })
      }
    }

    return NextResponse.json(
      {
        biases,
        totalDetected: biases.length,
        message: biases.length > 0 ? 'Cognitive biases detected in your spending patterns' : 'No major cognitive biases detected',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error detecting cognitive biases:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
