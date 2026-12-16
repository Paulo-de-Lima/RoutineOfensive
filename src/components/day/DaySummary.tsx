import { Star, Zap } from 'lucide-react'
import type { DayStats } from '@/domain/engine'
import { formatMinutes, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ProgressRing } from '@/components/ui/progress'

/** Resumo do dia: anel de progresso, metas concluídas e XP. */
export function DaySummary({ day, compact = false, className }: { day: DayStats; compact?: boolean; className?: string }) {
  const color = day.perfect ? 'var(--success)' : 'var(--brand)'
  const ringSize = compact ? 84 : 116
  return (
    <section className={cn('card p-4 sm:p-5', className)} aria-label="Resumo do dia">
      <div className={cn('flex items-center', compact ? 'gap-4' : 'gap-5')}>
        <ProgressRing value={day.progress} size={ringSize} stroke={compact ? 8 : 10} color={color} label={`Progresso do dia: ${formatPercent(day.progress)}`}>
          <div>
            <span className={cn('block font-extrabold tracking-tight', compact ? 'text-xl' : 'text-[28px] leading-none')}>
              {day.required ? formatPercent(day.progress) : '—'}
            </span>
            {!compact ? <span className="mt-1 block text-[11px] font-semibold text-muted">do dia</span> : null}
          </div>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-muted">{day.rest ? 'Dia de folga' : 'Progresso do dia'}</p>
          <p className={cn('font-bold leading-snug', compact ? 'text-base' : 'text-lg')}>
            {day.required ? `${day.completed} de ${day.required} metas` : day.rest ? 'Descanso merecido' : 'Sem metas diárias'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--xp)_14%,transparent)] px-2 text-xs font-bold text-xp-text">
              <Zap className="size-3.5" aria-hidden /> +{day.xp} XP
            </span>
            {day.minutes > 0 ? (
              <span className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2 text-xs font-semibold text-muted">{formatMinutes(day.minutes)}</span>
            ) : null}
            {day.perfect ? (
              <span className="inline-flex h-6 animate-pop items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--success)_16%,transparent)] px-2 text-xs font-bold text-success-text">
                <Star className="size-3.5 fill-current" aria-hidden /> Dia perfeito
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
