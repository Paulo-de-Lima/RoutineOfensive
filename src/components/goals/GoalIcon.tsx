import { Check } from 'lucide-react'
import { colorVar } from '@/domain/goals'
import type { ColorKey } from '@/domain/types'
import { cn } from '@/lib/utils'
import { AppIcon } from '@/lib/icons'

export function GoalIcon({
  icon,
  color,
  size = 'md',
  done = false,
  className,
}: {
  icon: string
  color: ColorKey
  size?: 'sm' | 'md' | 'lg'
  done?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'tint relative grid shrink-0 place-items-center',
        size === 'sm' && 'size-8 rounded-lg text-base',
        size === 'md' && 'size-11 rounded-xl text-[22px]',
        size === 'lg' && 'size-14 rounded-2xl text-[28px]',
        className,
      )}
      style={{ ['--c' as string]: colorVar(color) }}
      aria-hidden
    >
      <AppIcon name={icon} className="size-[0.95em]" />
      {done ? (
        <span className="absolute -bottom-1 -right-1 grid size-[18px] animate-pop place-items-center rounded-full border-2 border-surface bg-success text-white">
          <Check className="size-2.5" strokeWidth={4} />
        </span>
      ) : null}
    </span>
  )
}
