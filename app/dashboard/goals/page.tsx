'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react'

interface Goal {
  id: string
  goal_name: string
  goal_type: 'savings_goal' | 'spending_limit'
  target_amount: number
  current_progress: number
  time_period: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  category?: string
  status: 'active' | 'completed' | 'paused'
  priority: number
  description?: string
}

const goalTypeEmoji = {
  savings_goal: '💰',
  spending_limit: '🛑',
}

const periodEmoji = {
  weekly: '📅',
  monthly: '🗓️',
  quarterly: '📊',
  yearly: '📈',
}

export default function GoalsPage() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    goalName: '',
    goalType: 'savings_goal' as 'savings_goal' | 'spending_limit',
    targetAmount: '',
    timePeriod: 'monthly' as 'weekly' | 'monthly' | 'quarterly' | 'yearly',
    category: '',
    description: '',
  })

  useEffect(() => {
    const fetchGoals = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          router.push('/auth/login')
          return
        }

        setUser(user)

        const { data: goalsData, error: goalsError } = await supabase
          .from('user_goals')
          .select('*')
          .eq('user_id', user.id)
          .order('priority', { ascending: true })

        if (goalsError) throw goalsError
        setGoals(goalsData || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch goals')
      } finally {
        setLoading(false)
      }
    }

    fetchGoals()
  }, [router, supabase])

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!formData.goalName || !formData.targetAmount) {
      setError('Please fill in all required fields')
      return
    }

    try {
      const { data: newGoal, error: insertError } = await supabase
        .from('user_goals')
        .insert({
          user_id: user.id,
          goal_name: formData.goalName,
          goal_type: formData.goalType,
          target_amount: parseFloat(formData.targetAmount),
          time_period: formData.timePeriod,
          category: formData.category || null,
          description: formData.description,
          priority: goals.length + 1,
        })
        .select()
        .single()

      if (insertError) throw insertError

      setGoals([...goals, newGoal])
      setFormData({
        goalName: '',
        goalType: 'savings_goal',
        targetAmount: '',
        timePeriod: 'monthly',
        category: '',
        description: '',
      })
      setShowForm(false)
      setSuccess('Goal added successfully!')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add goal')
    }
  }

  const handleDeleteGoal = async (goalId: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('user_goals')
        .delete()
        .eq('id', goalId)
        .eq('user_id', user.id)

      if (deleteError) throw deleteError

      setGoals(goals.filter((g) => g.id !== goalId))
      setSuccess('Goal deleted successfully!')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete goal')
    }
  }

  const handleCompleteGoal = async (goalId: string) => {
    try {
      const { error: updateError } = await supabase
        .from('user_goals')
        .update({ status: 'completed' })
        .eq('id', goalId)
        .eq('user_id', user.id)

      if (updateError) throw updateError

      setGoals(goals.map((g) => (g.id === goalId ? { ...g, status: 'completed' } : g)))
      setSuccess('Goal marked as completed!')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update goal')
    }
  }

  const getProgressPercentage = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your goals...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Financial Goals</h1>
          <p className="text-muted-foreground mt-2">
            Set and track your savings goals and spending limits. The system measures progress automatically.
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Goal
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive text-destructive rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>{success}</div>
        </div>
      )}

      {/* Add Goal Form */}
      {showForm && (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle>Create New Goal</CardTitle>
            <CardDescription>Set a savings goal or spending limit</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddGoal} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Goal Name *</Label>
                  <Input
                    placeholder="e.g., Emergency Fund"
                    value={formData.goalName}
                    onChange={(e) => setFormData({ ...formData, goalName: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Goal Type *</Label>
                  <select
                    className="w-full px-3 py-2 rounded-md border border-input bg-card"
                    value={formData.goalType}
                    onChange={(e) => setFormData({ ...formData, goalType: e.target.value as any })}
                  >
                    <option value="savings_goal">Savings Goal</option>
                    <option value="spending_limit">Spending Limit</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Target Amount (₹) *</Label>
                  <Input
                    type="number"
                    placeholder="10000"
                    value={formData.targetAmount}
                    onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Time Period</Label>
                  <select
                    className="w-full px-3 py-2 rounded-md border border-input bg-card"
                    value={formData.timePeriod}
                    onChange={(e) => setFormData({ ...formData, timePeriod: e.target.value as any })}
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Category (Optional)</Label>
                  <Input
                    placeholder="e.g., Food, Shopping"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description (Optional)</Label>
                  <Input
                    placeholder="Add notes about this goal"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="bg-primary text-primary-foreground">
                  Create Goal
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Goals List */}
      {goals.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-4">No goals yet. Create your first goal to get started!</p>
            <Button onClick={() => setShowForm(true)}>Create First Goal</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const progressPercent = getProgressPercentage(goal.current_progress, goal.target_amount)
            const isCompleted = goal.status === 'completed'

            return (
              <Card key={goal.id} className={isCompleted ? 'border-green-200 bg-green-50/30' : ''}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <span>{goalTypeEmoji[goal.goal_type]}</span>
                        {goal.goal_name}
                      </CardTitle>
                      <CardDescription className="mt-2 flex items-center gap-2">
                        <span>{periodEmoji[goal.time_period]}</span>
                        {goal.time_period.charAt(0).toUpperCase() + goal.time_period.slice(1)} goal
                        {goal.category && ` • ${goal.category}`}
                      </CardDescription>
                    </div>
                    {isCompleted && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {goal.description && <p className="text-sm text-muted-foreground">{goal.description}</p>}

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Progress</span>
                      <span className="text-muted-foreground">
                        ₹{goal.current_progress.toFixed(0)} / ₹{goal.target_amount.toFixed(0)}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-primary to-accent h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-muted-foreground">{progressPercent.toFixed(0)}% Complete</p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-2">
                    {!isCompleted && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCompleteGoal(goal.id)}
                        className="flex-1"
                      >
                        Mark Complete
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
