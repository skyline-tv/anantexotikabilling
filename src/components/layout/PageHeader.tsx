import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  description?: string
  icon?: LucideIcon
  action?: React.ReactNode
  className?: string
}

export function PageHeader({ title, description, icon: Icon, action, className }: PageHeaderProps) {
  return (
    <div className={cn('animate-fade-up', className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          {Icon && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl gold-gradient shadow-lg">
              <Icon className="h-6 w-6 text-[var(--color-foreground)]" />
            </div>
          )}
          <div>
            <h1 className="font-brand text-2xl font-semibold tracking-wide text-[var(--color-foreground)] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{description}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="gold-divider mt-6" />
    </div>
  )
}
