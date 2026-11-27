import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import { cn } from '../lib/utils'

interface OptionCardProps {
  selected: boolean
  onClick: () => void
  title: string
  description?: string
  icon: LucideIcon
  badge?: string
}

export function OptionCard({ selected, onClick, title, description, icon: Icon, badge }: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'relative flex w-full items-start gap-3 rounded-2xl border p-4 text-start transition-all',
        selected
          ? 'border-pine-500 bg-pine-50/70 shadow-[0_0_0_3px_rgba(5,150,112,0.08)]'
          : 'border-navy-200 bg-white hover:border-navy-300 hover:bg-navy-50/40',
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
          selected ? 'bg-pine-600 text-white' : 'bg-navy-50 text-navy-500',
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-bold text-navy-900">{title}</span>
          {badge && (
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-pine-700 ring-1 ring-pine-200">
              {badge}
            </span>
          )}
        </span>
        {description && <span className="mt-1 block text-xs leading-relaxed text-navy-500">{description}</span>}
      </span>
      <span
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
          selected ? 'border-pine-600 bg-pine-600 text-white' : 'border-navy-200 bg-white',
        )}
      >
        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
    </button>
  )
}
