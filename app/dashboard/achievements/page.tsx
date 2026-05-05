'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'

interface GamificationStats {
  id: string
  user_id: string
  total_points: number
  current_streak: number
  max_streak: number
  badges_earned: string[]
  achievement_level: string
  last_activity_date: string
  total_nudges_acted_on: number
  total_goals_completed: number
  level: number
  xp_current: number
  xp_needed_for_next_level: number
}

const BADGES = {
  first_step: {
    name: 'First Step',
    description: 'Log your first transaction',
    icon: '👣',
    points: 10,
  },
  spender: {
    name: 'Power Spender',
    description: 'Log 10 transactions',
    icon: '💳',
    points: 50,
  },
  saver: {
    name: 'Savvy Saver',
    description: 'Act on 5 savings nudges',
    icon: '🏦',
    points: 100,
  },
  streak_master: {
    name: 'Streak Master',
    description: 'Maintain a 7-day activity streak',
    icon: '🔥',
    points: 150,
  },
  achievement_hunter: {
    name: 'Achievement Hunter',
    description: 'Earn 5 badges',
    icon: '🏆',
    points: 200,
  },
  financial_guru: {
    name: 'Financial Guru',
    description: 'Reach level 10',
    icon: '🧠',
    points: 500,
  },
  generous: {
    name: 'Generous',
    description: 'Share nudges 3 times',
    icon: '🤝',
    points: 75,
  },
  consistent: {
    name: 'Consistent',
    description: 'Maintain a 30-day streak',
    icon: '⭐',
    points: 300,
  },
}

export default function AchievementsPage() {
  const [stats, setStats] = useState<GamificationStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/profile')
        if (!response.ok) {
          throw new Error('Failed to fetch gamification stats')
        }
        const data = await response.json()
        setStats(data.gamification)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading achievements...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">No stats available</p>
      </div>
    )
  }

  const progressPercentage = (stats.xp_current / stats.xp_needed_for_next_level) * 100
  const earnedBadges = stats.badges_earned || []
  const availableBadges = Object.entries(BADGES)
  const levelTiers = {
    bronze: { minLevel: 1, color: 'bg-yellow-700' },
    silver: { minLevel: 5, color: 'bg-gray-400' },
    gold: { minLevel: 10, color: 'bg-yellow-400' },
    platinum: { minLevel: 20, color: 'bg-blue-400' },
    diamond: { minLevel: 30, color: 'bg-cyan-400' },
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Achievements & Gamification</h1>
        <p className="text-muted-foreground mt-2">Track your progress and earn rewards</p>
      </div>

      {/* Level & XP Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Level {stats.level}</span>
            <span className="text-2xl">{Object.values(levelTiers).find(
              (tier) => stats.level >= tier.minLevel
            )?.color === levelTiers.platinum.color ? '💎' : 
            Object.values(levelTiers).find(
              (tier) => stats.level >= tier.minLevel
            )?.color === levelTiers.gold.color ? '🥇' :
            Object.values(levelTiers).find(
              (tier) => stats.level >= tier.minLevel
            )?.color === levelTiers.silver.color ? '🥈' : '🥉'}</span>
          </CardTitle>
          <CardDescription>
            {stats.achievement_level.charAt(0).toUpperCase() + stats.achievement_level.slice(1)} Status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium">Experience Progress</span>
              <span className="text-sm text-muted-foreground">
                {stats.xp_current} / {stats.xp_needed_for_next_level} XP
              </span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{stats.total_points}</p>
              <p className="text-xs text-muted-foreground">Total Points</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-accent">{stats.current_streak}</p>
              <p className="text-xs text-muted-foreground">Current Streak</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-secondary">{stats.max_streak}</p>
              <p className="text-xs text-muted-foreground">Max Streak</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="border-l-2 border-primary pl-4">
            <p className="text-2xl font-bold">{stats.total_nudges_acted_on}</p>
            <p className="text-sm text-muted-foreground">Nudges Acted Upon</p>
          </div>
          <div className="border-l-2 border-accent pl-4">
            <p className="text-2xl font-bold">{stats.total_goals_completed}</p>
            <p className="text-sm text-muted-foreground">Goals Completed</p>
          </div>
          {stats.last_activity_date && (
            <div className="col-span-2 border-l-2 border-secondary pl-4">
              <p className="text-sm text-muted-foreground">Last Active</p>
              <p className="text-sm font-medium">
                {new Date(stats.last_activity_date).toLocaleDateString()}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader>
          <CardTitle>Badges</CardTitle>
          <CardDescription>
            {earnedBadges.length} of {availableBadges.length} badges earned
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {availableBadges.map(([key, badge]) => {
              const isEarned = earnedBadges.includes(key)
              return (
                <div
                  key={key}
                  className={`p-4 rounded-lg border text-center transition-all ${
                    isEarned
                      ? 'bg-accent/10 border-accent'
                      : 'bg-muted/50 border-muted opacity-50'
                  }`}
                >
                  <p className="text-3xl mb-2">{badge.icon}</p>
                  <p className="text-sm font-semibold">{badge.name}</p>
                  <p className="text-xs text-muted-foreground mb-2">{badge.description}</p>
                  <Badge variant={isEarned ? 'default' : 'secondary'}>
                    {badge.points} pts
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Milestone Goals */}
      <Card>
        <CardHeader>
          <CardTitle>Next Milestones</CardTitle>
          <CardDescription>Continue your journey to unlock rewards</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span>Reach Level {stats.level + 5}</span>
              <span className="text-sm text-muted-foreground">+500 XP</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Maintain {stats.current_streak + 7}-Day Streak</span>
              <span className="text-sm text-muted-foreground">+300 XP</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Earn 10 Total Badges</span>
              <span className="text-sm text-muted-foreground">+250 XP</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Act On 50 Nudges</span>
              <span className="text-sm text-muted-foreground">+400 XP</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
