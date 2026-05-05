import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  icon?: React.ReactNode
  trend?: {
    value: number
    direction: 'up' | 'down'
  }
  className?: string
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  className,
}: StatCardProps) {
  return (
    <Card className={cn('hover:border-primary/50 transition-smooth animate-fade-in-up bg-gradient-to-br from-card to-card/50', className)}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-2 font-medium uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">{value}</p>
            {trend && (
              <p
                className={cn(
                  'text-xs mt-2',
                  trend.direction === 'up' ? 'text-accent' : 'text-destructive'
                )}
              >
                {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.value)}%
              </p>
            )}
          </div>
          {icon && <div className="text-4xl ml-4 animate-float">{icon}</div>}
        </div>
      </CardContent>
    </Card>
  )
}
