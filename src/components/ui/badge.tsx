import * as React from 'react'
import { cn } from '@/lib/utils'

function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'sale' | 'purchase' }) {
  const variants = {
    default: 'gold-gradient text-[var(--color-foreground)] font-semibold',
    secondary: 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]',
    destructive: 'bg-[var(--color-destructive)] text-white',
    outline: 'border border-[var(--color-border)] text-[var(--color-foreground)] bg-transparent',
    sale: 'gold-gradient text-[var(--color-foreground)] font-semibold',
    purchase: 'bg-[var(--color-gold-dark)]/15 text-[var(--color-gold-dark)] border border-[var(--color-gold-dark)]/30',
  }
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium uppercase tracking-wide',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}

export { Badge }
