import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, invalid, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-11 w-full appearance-none rounded-xl border border-navy-200 bg-white px-3.5 pe-9 text-sm text-navy-900 shadow-sm transition-colors focus-visible:border-pine-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pine-500/10 disabled:cursor-not-allowed disabled:bg-navy-50 disabled:text-navy-400',
          invalid && 'border-coral/70 focus-visible:border-coral',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
      />
    </div>
  ),
)

Select.displayName = 'Select'
