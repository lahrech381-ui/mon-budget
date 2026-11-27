import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'

export function Toaster() {
  const { toasts, dismissToast, t } = useApp()
  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  }
  const tones = {
    success: 'border-pine-200 bg-white text-pine-700',
    error: 'border-coral/30 bg-white text-coral',
    warning: 'border-gold/40 bg-white text-[#8c6114]',
    info: 'border-navy-200 bg-white text-navy-700',
  }
  const iconTones = {
    success: 'bg-pine-50 text-pine-600',
    error: 'bg-coral/10 text-coral',
    warning: 'bg-gold/15 text-[#a9791d]',
    info: 'bg-navy-50 text-navy-600',
  }

  return (
    <div
      className="pointer-events-none fixed bottom-4 end-4 z-[200] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:end-6"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon = icons[toast.tone]
        return (
          <div
            key={toast.id}
            className={cn(
              'toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-float',
              tones[toast.tone],
            )}
          >
            <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', iconTones[toast.tone])}>
              <Icon className="h-4 w-4" />
            </span>
            <p className="flex-1 pt-0.5 text-sm font-semibold leading-snug text-navy-800">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-navy-400 transition-colors hover:bg-navy-50 hover:text-navy-700"
              aria-label={t('common.close')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
