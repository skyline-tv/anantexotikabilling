import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--color-accent)] ring-1 ring-[var(--color-border)]">
        <Icon className="h-9 w-9 text-[var(--color-gold-muted)]" />
      </div>
      <h3 className="font-brand text-lg font-semibold tracking-wide">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm text-[var(--color-muted-foreground)]">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
