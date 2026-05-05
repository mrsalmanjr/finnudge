'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface NudgeCardProps {
  id: string
  title: string
  content: string
  type: string
  priority: 'low' | 'medium' | 'high'
  onInteract?: (nudgeId: string, type: string) => void
}

const nudgeTypeIcons: { [key: string]: string } = {
  spending_alert: '💰',
  saving_opportunity: '🏦',
  investment_advice: '📈',
  budget_insight: '📊',
  debt_payoff: '💳',
  goal_progress: '🎯',
}

const priorityColors = {
  low: 'bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-500',
  medium: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-500',
  high: 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-300 dark:border-red-500',
}

export function NudgeCard({
  id,
  title,
  content,
  type,
  priority,
  onInteract,
}: NudgeCardProps) {
  const [loading, setLoading] = useState(false)

  const handleAction = async (actionType: string) => {
    setLoading(true)
    try {
      await fetch('/api/nudges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nudgeId: id,
          interactionType: actionType,
        }),
      })
      onInteract?.(id, actionType)
    } catch (error) {
      console.error('[v0] Nudge interaction error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="relative overflow-hidden hover:shadow-xl transition-smooth animate-fade-in-up hover:border-primary/50 group">
      <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary via-accent to-secondary group-hover:animate-glow" />
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">{nudgeTypeIcons[type] || '💡'}</span>
              <Badge variant="outline">{type.replace(/_/g, ' ')}</Badge>
              <Badge
                className={cn(
                  'ml-auto',
                  priorityColors[priority] || priorityColors.medium
                )}
                variant="outline"
              >
                {priority}
              </Badge>
            </div>
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground leading-relaxed">{content}</p>
        <div className="flex gap-2 pt-4">
          <Button
            size="sm"
            variant="default"
            disabled={loading}
            onClick={() => handleAction('acted_on')}
            className="flex-1 btn-elevated"
          >
            {loading ? 'Saving...' : 'Act On This'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => handleAction('dismissed')}
            className="transition-smooth"
          >
            Dismiss
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
