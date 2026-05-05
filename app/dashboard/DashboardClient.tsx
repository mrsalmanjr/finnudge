'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatCard } from '@/components/stat-card'
import { NudgeCard } from '@/components/nudge-card'
import { AlertCircle, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

interface DashboardClientProps {
  data: {
    spending_summary: any
    category_breakdown: any[]
    patterns: any[]
    biases: any[]
    nudges: any[]
    healthScore: any
  }
  user: any
}

export default function DashboardClient({ data, user }: DashboardClientProps) {
  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-purple-600 to-accent bg-clip-text text-transparent">
            Welcome back, {user?.email?.split('@')[0]}
          </h1>
          <p className="text-muted-foreground mt-2">
            Your personal financial coach has analyzed your latest patterns.
          </p>
        </div>
        {data?.healthScore && (
          <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/20 backdrop-blur-sm min-w-[240px]">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="transparent"
                      className="text-muted"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="transparent"
                      strokeDasharray={175.9}
                      strokeDashoffset={175.9 - (175.9 * data.healthScore.score) / 100}
                      className="text-primary transition-all duration-1000"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-bold text-lg">
                    {data.healthScore.score}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Health Score</p>
                  <p className="text-xl font-bold capitalize text-primary">{data.healthScore.status}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up">
        <StatCard
          label="Total Income"
          value={`₹${data.spending_summary.total_income?.toLocaleString() || '0'}`}
          icon="📈"
        />
        <StatCard
          label="Total Expenses"
          value={`₹${data.spending_summary.total_expense?.toLocaleString() || '0'}`}
          icon="💰"
        />
        <StatCard
          label="Savings"
          value={`₹${data.spending_summary.savings_amount?.toLocaleString() || '0'}`}
          icon="🎯"
        />
        <StatCard
          label="Savings Rate"
          value={`${data.spending_summary.savings_percentage?.toFixed(1) || '0'}%`}
          icon="📊"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up animation-delay-200">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="elevated">
              <CardHeader>
                <CardTitle className="text-lg">Income vs Expense</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Income', value: data.spending_summary.total_income || 0 },
                        { name: 'Expenses', value: data.spending_summary.total_expense || 0 },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill="var(--primary)" />
                      <Cell fill="var(--destructive)" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="elevated">
              <CardHeader>
                <CardTitle className="text-lg">Top Spending</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data.category_breakdown.slice(0, 5)}>
                    <XAxis dataKey="category" hide />
                    <YAxis hide />
                    <Tooltip />
                    <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Active Nudges</h3>
              <Link href="/dashboard/nudges">
                <Button variant="ghost" size="sm" className="gap-2">
                  View All <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="grid gap-4">
              {data.nudges.length > 0 ? (
                data.nudges.slice(0, 3).map((nudge) => (
                  <NudgeCard
                    key={nudge.id}
                    id={nudge.id}
                    title={nudge.title}
                    content={nudge.content}
                    type={nudge.nudge_type}
                    priority={nudge.priority_level}
                  />
                ))
              ) : (
                <Card className="p-8 text-center border-dashed">
                  <p className="text-muted-foreground">No nudges available yet. Upload a statement to get started!</p>
                </Card>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="elevated border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                Coach Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.biases.length > 0 ? (
                data.biases.slice(0, 2).map((bias, idx) => (
                  <div key={idx} className="space-y-1">
                    <p className="text-sm font-bold">{bias.name}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{bias.recommendation}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">Complete your profile for behavioral analysis.</p>
              )}
              <Link href="/dashboard/bias-detection" className="block">
                <Button variant="outline" className="w-full text-xs h-8">Full Bias Report</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent" />
                Patterns
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.patterns.length > 0 ? (
                data.patterns.slice(0, 3).map((pattern, idx) => (
                  <div key={idx} className="p-2 bg-muted/50 rounded text-xs">
                    {pattern.description}
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground text-center py-4">Analyzing patterns...</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
