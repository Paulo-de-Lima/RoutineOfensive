import { Check, Flame, Shield, X } from 'lucide-react'
import type { StreakMark } from '@/domain/engine'
import { getDay } from '@/domain/engine'
import { MAX_SHIELDS, SHIELD_EVERY_DAYS } from '@/domain/xp'
import { addDays, weekdayOf } from '@/lib/date'
import { WEEKDAYS_LETTER, formatDateMedium } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'

const MARK_LABEL: Record<StreakMark, string> = {
  success: 'contou para a ofensiva',
  protected: 'salvo por um escudo',
  broken: 'ofensiva perdida',
  neutral: 'sem metas agendadas',
  pending: 'pendente',
  rest: 'dia de folga',
}

const RULE_HINT = {
  any: 'registre qualquer progresso',
  half: 'chegue a 50% das metas do dia',
  all: 'conclua todas as metas do dia',
}

export function StreakCard() {
  const engine = useEngine()
  const rule = useAppStore((s) => s.settings.streakRule)
  const { streak, today } = engine
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const toNextShield = SHIELD_EVERY_DAYS - (streak.current % SHIELD_EVERY_DAYS)

  return (
    <section className="card overflow-hidden p-4 sm:p-5" aria-labelledby="streak-title">
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'grid size-14 shrink-0 place-items-center rounded-2xl',
            streak.extendedToday ? 'bg-[color-mix(in_oklab,var(--brand)_16%,transparent)]' : 'bg-surface-2',
          )}
        >
          <Flame
            className={cn('size-8', streak.extendedToday ? 'animate-flicker fill-brand text-brand' : 'text-subtle')}
            aria-hidden
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="streak-title" className="text-[13px] font-semibold text-muted">
            Ofensiva
          </h2>
          <p className="text-2xl font-extrabold leading-tight tracking-tight">
            {streak.current} {streak.current === 1 ? 'dia' : 'dias'}
          </p>
          <p className={cn('mt-0.5 text-[13px] font-medium', streak.extendedToday ? 'text-success-text' : 'text-muted')}>
            {streak.extendedToday
              ? 'Hoje já está garantido!'
              : streak.atRisk
                ? `Para manter: ${RULE_HINT[rule]}.`
                : 'Registre algo hoje para acender a chama.'}
          </p>
        </div>
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1" aria-label="Últimos 7 dias">
        {days.map((date) => {
          const mark = date < engine.start ? 'neutral' : getDay(engine, date).mark
          return (
            <li key={date} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  'grid size-8 place-items-center rounded-full',
                  mark === 'success' && 'bg-brand text-[#1d0b02]',
                  mark === 'protected' && 'bg-[color-mix(in_oklab,var(--cat-blue)_18%,transparent)] text-[var(--cat-blue)]',
                  mark === 'broken' && 'bg-surface-2 text-subtle',
                  (mark === 'neutral' || mark === 'rest') && 'border border-dashed border-border-strong text-subtle',
                  mark === 'pending' && 'border-2 border-[color-mix(in_oklab,var(--brand)_60%,transparent)] text-brand',
                )}
                title={`${formatDateMedium(date)}: ${MARK_LABEL[mark]}`}
                aria-label={`${formatDateMedium(date)}: ${MARK_LABEL[mark]}`}
                role="img"
              >
                {mark === 'success' ? (
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                ) : mark === 'protected' ? (
                  <Shield className="size-4" aria-hidden />
                ) : mark === 'broken' ? (
                  <X className="size-3.5" aria-hidden />
                ) : mark === 'pending' ? (
                  <Flame className="size-3.5" aria-hidden />
                ) : null}
              </span>
              <span className={cn('text-[10px] font-semibold', date === today ? 'text-fg' : 'text-subtle')}>
                {WEEKDAYS_LETTER[weekdayOf(date)]}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Shield className="size-4 text-[var(--cat-blue)]" aria-hidden />
          {streak.shields}/{MAX_SHIELDS} escudos
        </span>
        <span className="text-muted">
          {streak.shields >= MAX_SHIELDS ? 'Estoque cheio' : `+1 escudo em ${toNextShield} ${toNextShield === 1 ? 'dia' : 'dias'}`} · recorde {streak.best}
        </span>
      </div>
    </section>
  )
}
