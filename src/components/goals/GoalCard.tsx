import { Check, ChevronDown, Flame, Minus, Play, Plus, Rocket, Square, Undo2 } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState, type FormEvent } from 'react'
import type { GoalDayResult, WeeklyOnDay } from '@/domain/engine'
import { colorVar, formatProgress } from '@/domain/goals'
import type { Goal, GoalRule } from '@/domain/types'
import { goalBaseXp, OVERACHIEVE_RATIO } from '@/domain/xp'
import type { DateKey } from '@/lib/date'
import { formatClock, formatMinutes, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useLogAction } from '@/hooks/useLogAction'
import { useNow, useTimerControls } from '@/hooks/useTimer'
import { useAppStore } from '@/store/appStore'
import { useUi } from '@/store/uiStore'
import { Meter } from '@/components/ui/progress'
import { GoalIcon } from './GoalIcon'

export type GoalEntry = { kind: 'day'; result: GoalDayResult } | { kind: 'week'; on: WeeklyOnDay }

interface Normalized {
  goal: Goal
  rule: GoalRule
  /** valor registrado no dia */
  value: number
  /** progresso mostrado na barra (diário ou semanal) */
  ratio: number
  done: boolean
  skipped: boolean
  weekly: boolean
  weekValue: number
  weekTarget: number
}

function normalize(entry: GoalEntry): Normalized {
  if (entry.kind === 'day') {
    const r = entry.result
    return {
      goal: r.goal,
      rule: r.rule,
      value: r.value,
      ratio: r.ratio,
      done: r.done && !r.skipped,
      skipped: r.skipped,
      weekly: false,
      weekValue: 0,
      weekTarget: 0,
    }
  }
  const { result, contribution } = entry.on
  return {
    goal: result.goal,
    rule: result.rule,
    value: contribution?.value ?? 0,
    ratio: result.ratio,
    done: result.done,
    skipped: false,
    weekly: true,
    weekValue: result.value,
    weekTarget: result.target,
  }
}

function subtitle(n: Normalized): string {
  const { goal, rule } = n
  if (n.skipped) return 'Pulada neste dia'
  if (!n.weekly) return formatProgress(goal, rule, n.value)
  const today =
    n.value > 0
      ? rule.metric === 'time'
        ? ` · hoje ${formatMinutes(n.value)}`
        : rule.metric === 'check'
          ? ' · hoje ✓'
          : ` · hoje +${formatNumber(n.value)}`
      : ''
  if (rule.metric === 'time') return `${formatMinutes(n.weekValue)} de ${formatMinutes(n.weekTarget)} na semana${today}`
  if (rule.metric === 'check') return `${n.weekValue} de ${n.weekTarget} ${n.weekTarget === 1 ? 'vez' : 'vezes'} na semana${today}`
  return `${formatNumber(n.weekValue)} de ${formatNumber(n.weekTarget)} ${goal.unit} na semana${today}`
}

export function GoalCard({ entry, date, streak }: { entry: GoalEntry; date: DateKey; streak?: number }) {
  const n = normalize(entry)
  const { goal, rule } = n
  const openDaySheet = useUi((s) => s.openDaySheet)
  const setSkipped = useAppStore((s) => s.setSkipped)
  const [expanded, setExpanded] = useState(false)
  const xp = goalBaseXp(rule)
  const over = !n.weekly && n.ratio >= OVERACHIEVE_RATIO
  const showMeter = !(rule.metric === 'check' && !n.weekly)

  return (
    <article
      className={cn(
        'card p-3 transition-[border-color,background-color] duration-300 sm:p-4',
        n.done && 'border-[color-mix(in_oklab,var(--success)_38%,transparent)]',
        n.skipped && 'opacity-60',
      )}
      style={{ ['--c' as string]: colorVar(goal.color) }}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={() => openDaySheet(goal.id, date)}
          className="-m-1 flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left transition-colors hover:bg-surface-2/60"
          aria-label={`${goal.title}: ${subtitle(n)}. Abrir detalhes`}
        >
          <GoalIcon icon={goal.icon} color={goal.color} done={n.done} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold leading-snug">{goal.title}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-muted">
              <span className="truncate">{subtitle(n)}</span>
            </p>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
              {n.done ? (
                <span className="inline-flex items-center gap-1 text-success-text">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden /> Concluída
                </span>
              ) : (
                <span className="text-xp-text">+{xp} XP</span>
              )}
              {over ? (
                <span className="inline-flex items-center gap-1 text-brand-text">
                  · <Rocket className="size-3.5" aria-hidden /> Superou!
                </span>
              ) : null}
              {streak && streak > 1 ? (
                <span className="inline-flex items-center gap-0.5 text-muted">
                  · <Flame className="size-3.5 text-brand" aria-hidden />
                  {streak}
                  {n.weekly ? ' sem.' : ''}
                </span>
              ) : null}
            </div>
          </div>
        </button>

        {n.skipped ? (
          <button
            onClick={() => setSkipped(goal.id, date, false)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-[13px] font-semibold hover:bg-surface-3"
          >
            <Undo2 className="size-4" aria-hidden /> Retomar
          </button>
        ) : rule.metric === 'check' ? (
          <CheckButton goal={goal} date={date} checked={n.value > 0} />
        ) : rule.metric === 'count' ? (
          <Stepper goal={goal} date={date} value={n.value} />
        ) : rule.metric === 'time' ? (
          <TimeControl goal={goal} date={date} />
        ) : (
          <button
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={`checklist-${goal.id}-${date}`}
            className="inline-flex h-10 items-center gap-1 rounded-full bg-surface-2 pl-3 pr-2 text-sm font-bold tabular-nums transition-colors hover:bg-surface-3"
          >
            {n.value}/{rule.target}
            <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} aria-hidden />
          </button>
        )}
      </div>

      {showMeter && !n.skipped ? (
        <Meter className="mt-3" value={n.ratio} color={colorVar(goal.color)} height={5} label={`Progresso de ${goal.title}`} />
      ) : null}

      {rule.metric === 'checklist' && expanded ? (
        <ChecklistItems goal={goal} date={date} id={`checklist-${goal.id}-${date}`} />
      ) : null}
    </article>
  )
}

/* ------------------------------------------------------------------ */

export function CheckButton({ goal, date, checked, size = 'md' }: { goal: Goal; date: DateKey; checked: boolean; size?: 'md' | 'lg' }) {
  const logAction = useLogAction()
  const toggleCheck = useAppStore((s) => s.toggleCheck)
  return (
    <button
      aria-pressed={checked}
      aria-label={checked ? `Desmarcar ${goal.title}` : `Marcar ${goal.title} como feita`}
      onClick={(e) => {
        const el = e.currentTarget
        logAction(date, goal.id, el, () => toggleCheck(goal.id, date))
      }}
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 transition-[background-color,border-color,color] duration-200',
        size === 'lg' ? 'size-14' : 'size-11',
        checked
          ? 'animate-pop border-transparent bg-success text-white'
          : 'border-border-strong text-transparent hover:border-[var(--success)] hover:text-[color-mix(in_oklab,var(--success)_45%,transparent)]',
      )}
    >
      <Check className={size === 'lg' ? 'size-7' : 'size-5'} strokeWidth={3.2} aria-hidden />
    </button>
  )
}

export function Stepper({ goal, date, value }: { goal: Goal; date: DateKey; value: number }) {
  const logAction = useLogAction()
  const setValue = useAppStore((s) => s.setValue)
  const openDaySheet = useUi((s) => s.openDaySheet)
  const step = goal.step || 1
  return (
    <div className="flex items-center gap-0.5 rounded-full bg-surface-2 p-1">
      <button
        aria-label={`Diminuir ${goal.title}`}
        disabled={value <= 0}
        onClick={(e) => {
          const el = e.currentTarget
          logAction(date, goal.id, el, () => setValue(goal.id, date, Math.max(0, value - step)))
        }}
        className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-35"
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <button
        onClick={() => openDaySheet(goal.id, date)}
        className="min-w-9 rounded-md px-1 text-center text-[15px] font-bold tabular-nums"
        aria-label={`Valor atual: ${value}. Editar`}
      >
        {formatNumber(value)}
      </button>
      <button
        aria-label={`Adicionar ${step} em ${goal.title}`}
        onClick={(e) => {
          const el = e.currentTarget
          logAction(date, goal.id, el, () => setValue(goal.id, date, value + step))
        }}
        className="grid size-8 place-items-center rounded-full bg-primary text-primary-fg transition-transform active:scale-90"
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}

const QUICK_MINUTES = [5, 15, 30, 60]

export function TimeControl({ goal, date }: { goal: Goal; date: DateKey }) {
  const timer = useAppStore((s) => s.timer)
  const running = timer?.goalId === goal.id
  const now = useNow(running)
  const { start, stop } = useTimerControls()
  const logAction = useLogAction()
  const setValue = useAppStore((s) => s.setValue)
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')

  const add = (minutes: number, el: Element | null) => {
    if (!(minutes > 0)) return
    const current = useAppStore.getState().logs[date]?.[goal.id]
    const base = current && !current.skipped ? current.value : 0
    logAction(date, goal.id, el, () => setValue(goal.id, date, base + minutes))
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    add(Math.round(Number(custom)), e.currentTarget)
    setCustom('')
    setOpen(false)
  }

  return (
    <div className="flex items-center gap-1 rounded-full bg-surface-2 p-1">
      {running && timer ? (
        <button
          onClick={(e) => stop(e.currentTarget)}
          className="flex h-8 items-center gap-1.5 rounded-full bg-brand pl-2.5 pr-3 text-sm font-bold tabular-nums text-[#1d0b02]"
          aria-label={`Parar cronômetro de ${goal.title}`}
        >
          <Square className="size-3 fill-current" aria-hidden />
          {formatClock((now - timer.startedAt) / 1000)}
        </button>
      ) : (
        <button
          onClick={() => start(goal.id, date)}
          className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-fg"
          aria-label={`Iniciar cronômetro de ${goal.title}`}
        >
          <Play className="size-4 fill-current" aria-hidden />
        </button>
      )}
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            className="grid size-8 place-items-center rounded-full bg-primary text-primary-fg transition-transform active:scale-90"
            aria-label={`Adicionar tempo em ${goal.title}`}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            collisionPadding={12}
            className="z-50 w-64 animate-fade-in rounded-2xl border border-border bg-surface p-3 shadow-pop outline-none"
          >
            <p className="mb-2 text-xs font-semibold text-muted">Adicionar tempo</p>
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_MINUTES.map((m) => (
                <button
                  key={m}
                  onClick={(e) => {
                    add(m, e.currentTarget)
                    setOpen(false)
                  }}
                  className="h-9 rounded-lg bg-surface-2 text-[13px] font-bold transition-colors hover:bg-surface-3"
                >
                  +{m >= 60 ? '1h' : m}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="mt-2 flex gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Minutos"
                aria-label="Minutos para adicionar"
                className="field h-9 flex-1 px-2.5"
              />
              <button type="submit" className="h-9 rounded-lg bg-primary px-3 text-[13px] font-bold text-primary-fg">
                Somar
              </button>
            </form>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}

export function ChecklistItems({ goal, date, id }: { goal: Goal; date: DateKey; id?: string }) {
  const logAction = useLogAction()
  const toggle = useAppStore((s) => s.toggleChecklistItem)
  const checked = useAppStore((s) => s.logs[date]?.[goal.id]?.checked)
  const set = new Set(checked ?? [])
  return (
    <ul id={id} className="mt-3 grid gap-1 border-t border-border pt-3 sm:grid-cols-2">
      {goal.checklist.map((item) => {
        const on = set.has(item.id)
        return (
          <li key={item.id}>
            <button
              role="checkbox"
              aria-checked={on}
              onClick={(e) => {
                const el = e.currentTarget
                logAction(date, goal.id, el, () => toggle(goal.id, date, item.id))
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-2"
            >
              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors',
                  on ? 'border-transparent bg-success text-white' : 'border-border-strong',
                )}
              >
                {on ? <Check className="size-3" strokeWidth={4} aria-hidden /> : null}
              </span>
              <span className={cn('min-w-0 flex-1', on && 'text-muted line-through')}>{item.label}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
