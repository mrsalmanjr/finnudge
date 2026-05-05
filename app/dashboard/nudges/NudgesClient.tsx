'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  AlertCircle,
  TrendingDown,
  Target,
  DollarSign,
  Zap,
  ThumbsUp,
  ThumbsDown,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const nudgeIconMap: Record<string, any> = {
  spending_alert: AlertCircle,
  saving_opportunity: TrendingDown,
  budget_insight: DollarSign,
  goal_progress: Target,
  investment_advice: Zap,
  debt_payoff: AlertCircle,
}

const priorityColors: Record<string, string> = {
  high: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
}

export default function NudgesClient({ initialNudges, userId }: { initialNudges: any[], userId: string }) {
  const [nudges, setNudges] = useState(initialNudges)
  const [filter, setFilter] = useState<'all' | 'unread' | 'acted'>('all')
  const supabase = createClient()

  const handleDismiss = async (nudgeId: string) => {
    // Optimistic update
    setNudges(nudges.filter((n) => n.id !== nudgeId))
    await supabase.from('nudges').delete().eq('id', nudgeId)
  }

  const handleAction = async (nudgeId: string) => {
    // Track interaction
    await supabase.from('nudge_interactions').insert({
      nudge_id: nudgeId,
      user_id: userId,
      interaction_type: 'acted_on',
      timestamp: new Date().toISOString(),
    })

    handleDismiss(nudgeId)
  }

  const filteredNudges = nudges.filter((nudge) => {
    if (filter === 'all') return true
    if (filter === 'unread') return nudge.priority_level === 'high'
    if (filter === 'acted') return nudge.action_required
    return true
  })

  return (
    <div className="animate-fade-in-up">
      {/* Filters */}
      <div className="border-b border-border bg-card/50 rounded-t-xl overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex gap-3 items-center">
            <span className="text-sm text-muted-foreground font-medium">Filter:</span>
            {['all', 'unread', 'acted'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  filter === f
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Nudges List */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {filteredNudges.length === 0 ? (
          <Card className="p-12 text-center elevated">
            <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-foreground font-medium text-lg">All caught up!</p>
            <p className="text-muted-foreground text-sm mt-2">
              {filter === 'all'
                ? 'No new nudges at the moment. Keep tracking your expenses to get more insights.'
                : 'No nudges match your current filter'}
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredNudges.map((nudge) => {
              const Icon = nudgeIconMap[nudge.nudge_type] || Zap
              return (
                <Card key={nudge.id} className="p-6 elevated hover:shadow-xl transition-all hover:translate-y-[-2px] border-l-4 border-l-primary/30">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg flex-shrink-0">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-bold text-foreground">{nudge.title}</h3>
                            <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-full ${priorityColors[nudge.priority_level]}`}>
                              {nudge.priority_level}
                            </span>
                          </div>
                          <p className="text-muted-foreground text-sm leading-relaxed">{nudge.content}</p>

                          {nudge.impact_score && (
                            <div className="mt-4 flex items-center gap-3 bg-muted/30 p-2 rounded-md inline-flex">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Est. Impact</span>
                              <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-accent transition-all"
                                  style={{ width: `${Math.min(nudge.impact_score * 20, 100)}%` }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => handleDismiss(nudge.id)}
                          className="flex-shrink-0 text-muted-foreground hover:text-destructive transition-colors p-1"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 mt-6 pt-4 border-t border-border/50">
                        {nudge.action_required && nudge.action_url && (
                          <Button
                            onClick={() => handleAction(nudge.id)}
                            size="sm"
                            className="bg-accent text-accent-foreground hover:bg-accent/90 font-bold"
                          >
                            <ThumbsUp className="w-4 h-4 mr-2" />
                            Act Now
                          </Button>
                        )}
                        <Button
                          onClick={() => handleDismiss(nudge.id)}
                          variant="ghost"
                          size="sm"
                          className="hover:bg-muted/50"
                        >
                          <ThumbsDown className="w-4 h-4 mr-2" />
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
