import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none',
  {
    variants: {
      variant: {
        default: 'border-navy-200 bg-navy-50 text-navy-700',
        success: 'border-pine-200 bg-pine-50 text-pine-700',
        warning: 'border-gold/30 bg-[#fdf6e7] text-[#9a6a15]',
        danger: 'border-coral/20 bg-[#fdf0ee] text-[#b8463b]',
        info: 'border-navy-200 bg-navy-50 text-navy-600',
        outline: 'border-navy-200 bg-white text-navy-600',
        navy: 'border-navy-900 bg-navy-900 text-white',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { badgeVariants }
