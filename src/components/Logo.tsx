import { WalletCards } from 'lucide-react'
import { cn } from '../lib/utils'
import { useApp } from '../context/AppContext'

interface LogoProps {
  variant?: 'dark' | 'light'
  compact?: boolean
  onClick?: () => void
  className?: string
}

export function Logo({ variant = 'dark', compact = false, onClick, className }: LogoProps) {
  const { t } = useApp()
  const content = (
    <>
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm',
          variant === 'dark' ? 'bg-pine-500 text-navy-950' : 'bg-navy-900 text-pine-300',
        )}
      >
        <WalletCards className="h-5 w-5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cn('text-base font-extrabold tracking-tight', variant === 'dark' ? 'text-white' : 'text-navy-900')}>
            {t('app.name')}
          </span>
          <span className={cn('mt-1 text-[10px] font-semibold', variant === 'dark' ? 'text-navy-300' : 'text-navy-400')}>
            {t('app.tagline')}
          </span>
        </span>
      )}
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn('flex items-center gap-3 text-start', className)}
      >
        {content}
      </button>
    )
  }

  return <div className={cn('flex items-center gap-3', className)}>{content}</div>
}
