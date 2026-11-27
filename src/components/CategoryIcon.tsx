import { BusFront, HandHeart, Home, PiggyBank, Sparkles, type LucideIcon } from 'lucide-react'
import type { CategoryId } from '../types'
import { cn } from '../lib/utils'
import { CATEGORY_COLORS, CATEGORY_SOFT_COLORS } from '../lib/constants'

const ICONS: Record<CategoryId, LucideIcon> = {
  housing: Home,
  transport: BusFront,
  leisure: Sparkles,
  savings: PiggyBank,
  donation: HandHeart,
}

interface CategoryIconProps {
  category: CategoryId
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function CategoryIcon({ category, size = 'md', className }: CategoryIconProps) {
  const Icon = ICONS[category]
  const sizes = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-12 w-12 rounded-2xl',
  }
  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  }
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', sizes[size], className)}
      style={{ backgroundColor: CATEGORY_SOFT_COLORS[category], color: CATEGORY_COLORS[category] }}
    >
      <Icon className={iconSizes[size]} strokeWidth={2} />
    </span>
  )
}
