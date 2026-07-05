import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string
  subtitle?: string
  icon: LucideIcon
  trend?: 'up' | 'down' | 'neutral'
  className?: string
}

export function StatCard({ title, value, subtitle, icon: Icon, trend = 'neutral', className }: StatCardProps) {
  const iconColors = {
    up: 'text-[var(--color-gold-dark)] bg-[var(--color-accent)]',
    down: 'text-[var(--color-destructive)] bg-red-50',
    neutral: 'text-[var(--color-gold)] bg-[var(--color-accent)]',
  }

  return (
    <div
      className={cn(
        'luxury-card luxury-card-hover relative overflow-hidden p-6 animate-fade-up',
        className,
      )}
    >
      <div className="stat-accent" />
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {title}
          </p>
          <p className="font-brand text-2xl font-bold tracking-tight gold-gradient-text sm:text-3xl">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
          )}
        </div>
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', iconColors[trend])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}
