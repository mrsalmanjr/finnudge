'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface UserProfile {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  bio: string | null
  phone: string | null
  country: string | null
  preferred_language: string
  currency: string
}

interface FinancialProfile {
  id: string
  user_id: string
  risk_tolerance: string
  financial_goals: string[]
  monthly_income: number | null
  monthly_expenses: number | null
  savings_rate: number | null
  debt_amount: number | null
  emergency_fund_status: string
  investment_experience: string
  preferred_budget_method: string
}

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [financial, setFinancial] = useState<FinancialProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    full_name: '',
    bio: '',
    phone: '',
    country: '',
    currency: 'USD',
    preferred_language: 'en',
  })

  const [financialData, setFinancialData] = useState({
    risk_tolerance: 'moderate',
    financial_goals: [] as string[],
    monthly_income: '',
    monthly_expenses: '',
    emergency_fund_status: 'not_started',
    investment_experience: 'beginner',
  })

  const allGoals = [
    'Emergency Fund',
    'Debt Payoff',
    'Retirement',
    'Home Purchase',
    'Travel',
    'Education',
    'Wealth Building',
    'Early Retirement',
  ]

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/profile')
        if (!response.ok) throw new Error('Failed to fetch profile')
        const data = await response.json()
        setUser(data.user)
        setFinancial(data.financial)

        setFormData({
          full_name: data.user.full_name || '',
          bio: data.user.bio || '',
          phone: data.user.phone || '',
          country: data.user.country || '',
          currency: data.user.currency || 'USD',
          preferred_language: data.user.preferred_language || 'en',
        })

        setFinancialData({
          risk_tolerance: data.financial.risk_tolerance || 'moderate',
          financial_goals: data.financial.financial_goals || [],
          monthly_income: data.financial.monthly_income || '',
          monthly_expenses: data.financial.monthly_expenses || '',
          emergency_fund_status: data.financial.emergency_fund_status || 'not_started',
          investment_experience: data.financial.investment_experience || 'beginner',
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      // Update user profile
      const profileResponse = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!profileResponse.ok) throw new Error('Failed to update profile')

      setSuccess('Profile updated successfully!')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/auth/login')
    } catch (err) {
      setError('Failed to logout')
    }
  }

  const toggleGoal = (goal: string) => {
    setFinancialData((prev) => ({
      ...prev,
      financial_goals: prev.financial_goals.includes(goal)
        ? prev.financial_goals.filter((g) => g !== goal)
        : [...prev.financial_goals, goal],
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold">Profile & Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your account and financial preferences</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive text-destructive rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-accent/10 border border-accent text-accent rounded-lg">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your basic profile information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={user?.email || ''}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
            </div>

            <div>
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                }
                placeholder="John Doe"
              />
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              <Input
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell us about yourself..."
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+1 (555) 000-0000"
              />
            </div>

            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, country: e.target.value }))
                }
                placeholder="United States"
              />
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Customize your app experience</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="language">Preferred Language</Label>
              <Select
                value={formData.preferred_language}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, preferred_language: value }))
                }
              >
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="fr">French</SelectItem>
                  <SelectItem value="de">German</SelectItem>
                  <SelectItem value="ja">Japanese</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="currency">Preferred Currency</Label>
              <Select
                value={formData.currency}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, currency: value }))
                }
              >
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                  <SelectItem value="JPY">JPY (¥)</SelectItem>
                  <SelectItem value="CAD">CAD (C$)</SelectItem>
                  <SelectItem value="AUD">AUD (A$)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Financial Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Financial Profile</CardTitle>
            <CardDescription>Configure your financial goals and risk tolerance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="risk">Risk Tolerance</Label>
              <Select
                value={financialData.risk_tolerance}
                onValueChange={(value) =>
                  setFinancialData((prev) => ({ ...prev, risk_tolerance: value }))
                }
              >
                <SelectTrigger id="risk">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conservative">Conservative</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="aggressive">Aggressive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="income">Monthly Income</Label>
              <Input
                id="income"
                type="number"
                value={financialData.monthly_income}
                onChange={(e) =>
                  setFinancialData((prev) => ({
                    ...prev,
                    monthly_income: e.target.value,
                  }))
                }
                placeholder="0.00"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="expenses">Monthly Expenses</Label>
              <Input
                id="expenses"
                type="number"
                value={financialData.monthly_expenses}
                onChange={(e) =>
                  setFinancialData((prev) => ({
                    ...prev,
                    monthly_expenses: e.target.value,
                  }))
                }
                placeholder="0.00"
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="debt">Total Debt Amount</Label>
              <Input
                id="debt"
                type="number"
                disabled
                placeholder="View in dashboard"
                className="bg-muted"
              />
            </div>

            <div>
              <Label>Financial Goals</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {allGoals.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`p-3 rounded-lg border text-sm text-left transition-all ${
                      financialData.financial_goals.includes(goal)
                        ? 'border-accent bg-accent/10'
                        : 'border-border hover:border-primary'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="flex-1"
          >
            Logout
          </Button>
        </div>
      </form>
    </div>
  )
}
