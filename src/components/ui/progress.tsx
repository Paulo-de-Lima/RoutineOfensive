import type { ReactNode } from 'react'
import { clamp, cn } from '@/lib/utils'

/**
 * Medidor (meter): o trilho é um tom mais claro da MESMA cor do preenchimento,
 * assim o estado é lido em toda a barra.
 */
export function Meter({
  value,
  color = 'var(--brand)',
  height = 6,
  label,
  className,
}: {
  value: number
  color?: string
  height?: number
  label: string
  className?: string
}) {
  const pct = clamp(value, 0, 1) * 100
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('relative w-full overflow-hidden rounded-full', className)}
      style={{ height, backgroundColor: `color-mix(in oklab, ${color} 17%, transparent)` }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  )
}

/** Anel de progresso (indicador de um único valor contra o alvo do dia). */
export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  color = 'var(--brand)',
  label,
  children,
  className,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  label: string
  children?: ReactNode
  className?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = clamp(value, 0, 1)
  return (
    <div
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          style={{ stroke: `color-mix(in oklab, ${color} 17%, transparent)` }}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ stroke: color, transition: 'stroke-dashoffset 600ms cubic-bezier(.2,.8,.2,1), stroke 300ms' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted [&_svg]:size-6">{icon}</div>
      <p className="text-[15px] font-bold">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
