import { Loader2 } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'

export function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="app-bg flex min-h-screen flex-col items-center justify-center gap-6">
      <div className="login-icon-glow relative">
        <BrandLogo variant="both" className="relative" />
      </div>
      <div className="flex items-center gap-2 text-[var(--color-gold-dark)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-gold-mid)]" />
        <span className="font-brand text-sm tracking-[0.2em] uppercase">{message}</span>
      </div>
    </div>
  )
}
