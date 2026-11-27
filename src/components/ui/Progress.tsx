import { cn } from '../../lib/utils'

interface ProgressProps {
  value: number
  className?: string
  barClassName?: string
  status?: 'ok' | 'warning' | 'exceeded'
  showOverflow?: boolean
}

export function Progress({ value, className, barClassName, status = 'ok', showOverflow = true }: ProgressProps) {
  const safe = Number.isFinite(value) ? value : 0
  const width = Math.min(100, Math.max(0, safe))
  const colors = {
    ok: 'bg-pine-500',
    warning: 'bg-gold',
    exceeded: 'bg-coral',
  }
  return (
    <div
      className={cn('relative h-2.5 w-full overflow-hidden rounded-full bg-navy-100', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all duration-500',
          colors[status],
          showOverflow && status === 'exceeded' && 'animate-pulse',
          barClassName,
        )}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}
