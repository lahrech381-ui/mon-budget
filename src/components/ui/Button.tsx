import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-500/40 disabled:pointer-events-none disabled:opacity-50 active:translate-y-px',
  {
    variants: {
      variant: {
        primary: 'bg-navy-900 text-white shadow-sm hover:bg-navy-800',
        success: 'bg-pine-600 text-white shadow-sm hover:bg-pine-700',
        secondary: 'border border-navy-200 bg-white text-navy-800 hover:border-navy-300 hover:bg-navy-50',
        ghost: 'text-navy-600 hover:bg-navy-100/70 hover:text-navy-900',
        subtle: 'bg-navy-100 text-navy-800 hover:bg-navy-200',
        danger: 'bg-coral text-white shadow-sm hover:bg-[#cf5b4e]',
        'danger-ghost': 'text-coral hover:bg-coral/10',
        gold: 'bg-gold text-navy-950 shadow-sm hover:bg-[#d9a64e]',
        link: 'text-pine-700 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-3 text-xs',
        md: 'h-10 px-4',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-7 text-base',
        icon: 'h-10 w-10',
        'icon-sm': 'h-8 w-8',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
)

Button.displayName = 'Button'

export { buttonVariants }
