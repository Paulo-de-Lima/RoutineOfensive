import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Indicador: rótulo · valor · variação opcional (sinal + cor pela direção,
 * sempre com ícone e texto — nunca só cor).
 */
export function StatTile({
  label,
  value,
  icon,
  delta,
  deltaLabel,
  deltaText,
  goodWhenUp = true,
  hint,
  className,
}: {
  label: string
  value: ReactNode
  icon?: ReactNode
  /** variação relativa (0.12 = +12%) */
  delta?: number | null
  deltaLabel?: string
  /** texto pronto para a variação (substitui o percentual) */
  deltaText?: string
  goodWhenUp?: boolean
  hint?: ReactNode
  className?: string
}) {
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta)
  const direction = hasDelta ? (Math.abs(delta) < 0.005 ? 0 : delta > 0 ? 1 : -1) : 0
  const good = direction === 0 ? null : (direction > 0) === goodWhenUp
  const Icon = direction > 0 ? ArrowUpRight : direction < 0 ? ArrowDownRight : Minus
  return (
    <div className={cn('card p-4', className)}>
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted [&_svg]:size-4">
        {icon}
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-bold leading-tight tracking-tight">{value}</p>
      {hasDelta || deltaText ? (
        <p
          className={cn(
            'mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs font-semibold',
            good === true && 'text-success-text',
            good === false && 'text-danger-text',
            good === null && 'text-muted',
          )}
        >
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Icon className="size-3.5" aria-hidden />
            {deltaText ?? `${direction > 0 ? '+' : ''}${Math.round((delta ?? 0) * 100)}%`}
          </span>
          {deltaLabel ? <span className="whitespace-nowrap font-normal text-muted">{deltaLabel}</span> : null}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  )
}
