import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '../lib/utils'
import { Card } from './ui/Card'

interface StatCardProps {
  label: string
  value: string
  hint?: string
  icon: LucideIcon
  tone?: 'navy' | 'green' | 'gold' | 'coral' | 'blue'
  trend?: 'up' | 'down' | 'neutral'
  trendLabel?: string
  className?: string
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'navy',
  trend,
  trendLabel,
  className,
}: StatCardProps) {
  const tones = {
    navy: { bg: 'bg-navy-900', text: 'text-white', icon: 'bg-white/10 text-pine-300' },
    green: { bg: 'bg-pine-600', text: 'text-white', icon: 'bg-white/15 text-white' },
    gold: { bg: 'bg-[#fdf6e7]', text: 'text-navy-900', icon: 'bg-gold/20 text-[#9a6a15]' },
    coral: { bg: 'bg-[#fdf0ee]', text: 'text-navy-900', icon: 'bg-coral/15 text-coral' },
    blue: { bg: 'bg-navy-50', text: 'text-navy-900', icon: 'bg-white text-navy-700' },
  }
  const palette = tones[tone]
  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus

  return (
    <Card className={cn('overflow-hidden border-0 p-5', palette.bg, className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn('text-xs font-bold uppercase tracking-wide', tone === 'navy' || tone === 'green' ? 'text-white/65' : 'text-navy-500')}>
            {label}
          </p>
          <p className={cn('num mt-2 truncate text-xl font-extrabold tracking-tight sm:text-2xl', palette.text)}>
            {value}
          </p>
          {hint && (
            <p className={cn('mt-1 text-[11px] font-medium', tone === 'navy' || tone === 'green' ? 'text-white/60' : 'text-navy-500')}>
              {hint}
            </p>
          )}
        </div>
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', palette.icon)}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {trendLabel && (
        <div className={cn('mt-4 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold', tone === 'navy' || tone === 'green' ? 'bg-white/10 text-white/80' : 'bg-white/70 text-navy-600')}>
          <TrendIcon className="h-3 w-3" />
          {trendLabel}
        </div>
      )}
    </Card>
  )
}
