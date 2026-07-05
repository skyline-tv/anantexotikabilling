import { cn } from '@/lib/utils'

interface FilterBarProps {
  children: React.ReactNode
  className?: string
}

export function FilterBar({ children, className }: FilterBarProps) {
  return (
    <div className={cn('luxury-card flex flex-wrap items-end gap-4 p-4 sm:p-5', className)}>
      {children}
    </div>
  )
}

export function FilterField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-[140px] flex-1 space-y-1.5', className)}>
      <label className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
        {label}
      </label>
      {children}
    </div>
  )
}
