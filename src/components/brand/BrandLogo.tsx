import icon from '@/assets/icon.png'
import namelogo from '@/assets/namelogo.png'
import { cn } from '@/lib/utils'

type BrandLogoProps = {
  /** `icon` = A symbol only | `name` = wordmark only | `both`/`sidebar`/`full` = icon + name together */
  variant?: 'icon' | 'name' | 'both' | 'sidebar' | 'full'
  className?: string
}

export function BrandLogo({ variant = 'both', className }: BrandLogoProps) {
  if (variant === 'icon') {
    return (
      <img
        src={icon}
        alt="Anant Exotika"
        className={cn('h-9 w-9 object-contain drop-shadow-lg', className)}
      />
    )
  }

  if (variant === 'name') {
    return (
      <img
        src={namelogo}
        alt="Anant Exotika — Beyond Time Beyond Luxury"
        className={cn('mx-auto h-auto w-full max-w-[340px] object-contain', className)}
      />
    )
  }

  const sizes = {
    sidebar: { icon: 'h-12 w-12', name: 'max-w-[180px]' },
    full: { icon: 'h-20 w-20 sm:h-24 sm:w-24', name: 'max-w-[280px]' },
    both: { icon: 'h-14 w-14', name: 'max-w-[220px]' },
  }

  const size = sizes[variant === 'sidebar' ? 'sidebar' : variant === 'full' ? 'full' : 'both']

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <img
        src={icon}
        alt=""
        aria-hidden
        className={cn('object-contain drop-shadow-lg', size.icon)}
      />
      <img
        src={namelogo}
        alt="Anant Exotika — Beyond Time Beyond Luxury"
        className={cn('h-auto w-full object-contain', size.name)}
      />
    </div>
  )
}
