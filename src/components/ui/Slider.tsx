import { cn } from '../../lib/utils'

interface SliderProps {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
  className?: string
  ariaLabel?: string
  disabled?: boolean
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className,
  ariaLabel,
  disabled,
}: SliderProps) {
  const safeValue = Number.isFinite(value) ? value : 0
  const percentage = max > min ? ((safeValue - min) / (max - min)) * 100 : 0
  return (
    <input
      type="range"
      dir="ltr"
      min={min}
      max={max}
      step={step}
      value={safeValue}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(event) => onChange(Number(event.target.value))}
      className={cn('range-slider', className)}
      style={{
        background: `linear-gradient(to right, #059670 0%, #10b989 ${percentage}%, #e4ecf2 ${percentage}%, #e4ecf2 100%)`,
      }}
    />
  )
}
