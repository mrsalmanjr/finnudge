'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BarChart, LineChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { ThumbsUp, TrendingUp, MessageSquare } from 'lucide-react'

interface FeedbackData {
  nudgeEffectiveness: number
  totalNudgesReceived: number
  totalNudgesActedOn: number
  avgTimeToAction: number
  effectivenessOverTime: Array<{
    week: string
    effectiveness: number
    actedOn: number
  }>
  recentFeedback: Array<{
    nudgeTitle: string
    effectiveness: number
    behaviorChanged: boolean
    feedback: string
    daysToAction: number
  }>
  learningInsights: string[]
}

export default function FeedbackLoopPage() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      setUser(user)

      // Fetch feedback data
      try {
        const response = await fetch('/api/nudges/feedback')
        if (response.ok) {
          const data = await response.json()
          setFeedbackData(data)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load feedback')
      }

      setLoading(false)
    }

    checkUser()
  }, [router, supabase])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-8rem)]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading feedback analytics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Feedback Loop & Learning</h1>
        <p className="text-muted-foreground mt-2">
          Track how nudges are improving your financial behavior and guide our adaptive learning
        </p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive text-destructive rounded-lg">
          {error}
        </div>
      )}

      {!feedbackData ? (
        <Card>
          <CardContent className="pt-10 pb-10 text-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Feedback Data Available</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Start receiving and acting on nudges to generate feedback data and learn how they&apos;re helping you.
            </p>
            <Button onClick={() => router.push('/dashboard/nudges')}>
              View Your Nudges
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm">Overall Effectiveness</p>
                  <p className="text-3xl font-bold mt-2">
                    {feedbackData.nudgeEffectiveness.toFixed(0)}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">of nudges effective</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm">Nudges Received</p>
                  <p className="text-3xl font-bold mt-2">{feedbackData.totalNudgesReceived}</p>
                  <p className="text-xs text-muted-foreground mt-2">total nudges</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm">Action Rate</p>
                  <p className="text-3xl font-bold mt-2">
                    {feedbackData.totalNudgesReceived > 0
                      ? (
                          (feedbackData.totalNudgesActedOn /
                            feedbackData.totalNudgesReceived) *
                          100
                        ).toFixed(0)
                      : 0}
                    %
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">acted on</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm">Avg Time to Action</p>
                  <p className="text-3xl font-bold mt-2">
                    {feedbackData.avgTimeToAction.toFixed(0)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">days</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Effectiveness Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Effectiveness Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={feedbackData.effectivenessOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="week" stroke="var(--muted-foreground)" />
                  <YAxis stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="effectiveness"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    name="Effectiveness %"
                  />
                  <Line
                    type="monotone"
                    dataKey="actedOn"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    name="Nudges Acted On"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Recent Feedback */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ThumbsUp className="w-5 h-5" />
                Recent Feedback
              </CardTitle>
              <CardDescription>
                Your most recent nudge effectiveness ratings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {feedbackData.recentFeedback.map((item, idx) => (
                  <div
                    key={idx}
                    className="border border-border rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold">{item.nudgeTitle}</h4>
                        <p className="text-sm text-muted-foreground">
                          Acted in {item.daysToAction} days
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {[...Array(5)].map((_, i) => (
                          <span
                            key={i}
                            className={`text-lg ${
                              i < item.effectiveness
                                ? 'text-yellow-400'
                                : 'text-muted'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.feedback}</p>
                    {item.behaviorChanged && (
                      <div className="text-xs bg-primary/10 text-primary px-2 py-1 rounded w-fit">
                        ✓ Behavior improved
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Learning Insights */}
          {feedbackData.learningInsights.length > 0 && (
            <Card className="border-accent/30 bg-accent/5">
              <CardHeader>
                <CardTitle className="text-accent">AI Learning Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Based on your feedback, here&apos;s what the system is learning:
                </p>
                <ul className="space-y-2">
                  {feedbackData.learningInsights.map((insight, idx) => (
                    <li key={idx} className="flex gap-2 text-sm">
                      <span className="text-accent font-bold">✓</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Help Section */}
          <Card>
            <CardHeader>
              <CardTitle>How the Feedback Loop Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">1. Rate Nudges:</strong> Provide 1-5 star ratings on nudge effectiveness
              </p>
              <p>
                <strong className="text-foreground">2. Track Actions:</strong> Tell us if you acted on the nudge and how quickly
              </p>
              <p>
                <strong className="text-foreground">3. Report Behavior:</strong> Share whether it led to positive financial behavior change
              </p>
              <p>
                <strong className="text-foreground">4. AI Learns:</strong> Our system improves future nudges based on your feedback
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
