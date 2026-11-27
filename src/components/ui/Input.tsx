import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'flex h-11 w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-sm text-navy-900 shadow-sm transition-colors placeholder:text-navy-300 focus-visible:border-pine-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pine-500/10 disabled:cursor-not-allowed disabled:bg-navy-50 disabled:text-navy-400',
        invalid && 'border-coral/70 focus-visible:border-coral focus-visible:ring-coral/10',
        className,
      )}
      {...props}
    />
  ),
)

Input.displayName = 'Input'
