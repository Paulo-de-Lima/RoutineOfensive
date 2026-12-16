import { ChartColumn, Pencil, Quote } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { getDay } from '@/domain/engine'
import { colorVar, describeRule, formatValue, isActiveOn, ruleAt } from '@/domain/goals'
import { goalBaseXp } from '@/domain/xp'
import { formatMinutes, formatPercent, relativeDay } from '@/lib/format'
import { useLogAction } from '@/hooks/useLogAction'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useUi } from '@/store/uiStore'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/controls'
import { Modal } from '@/components/ui/Modal'
import { ProgressRing } from '@/components/ui/progress'
import { CheckButton, ChecklistItems, Stepper, TimeControl } from './GoalCard'
import { GoalIcon } from './GoalIcon'

export function GoalDaySheet() {
  const sheet = useUi((s) => s.daySheet)
  const close = useUi((s) => s.closeDaySheet)
  const goal = useAppStore((s) => s.goals.find((g) => g.id === sheet?.goalId))
  const today = useEngine().today
  const open = !!sheet && !!goal
  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && close()}
      title={
        goal ? (
          <span className="flex items-center gap-3">
            <GoalIcon icon={goal.icon} color={goal.color} size="sm" />
            <span className="truncate">{goal.title}</span>
          </span>
        ) : (
          ''
        )
      }
      description={sheet && goal ? `${relativeDay(sheet.date, today)} · ${describeRule(goal, ruleAt(goal, sheet.date))}` : undefined}
    >
      {sheet && goal ? <SheetBody goalId={goal.id} date={sheet.date} /> : null}
    </Modal>
  )
}

function SheetBody({ goalId, date }: { goalId: string; date: string }) {
  const engine = useEngine()
  const navigate = useNavigate()
  const goal = useAppStore((s) => s.goals.find((g) => g.id === goalId))!
  const setSkipped = useAppStore((s) => s.setSkipped)
  const openEditGoal = useUi((s) => s.openEditGoal)
  const close = useUi((s) => s.closeDaySheet)
  const rule = ruleAt(goal, date)
  const day = getDay(engine, date)
  const daily = day.dailies.find((d) => d.goal.id === goal.id) ?? day.extras.find((d) => d.goal.id === goal.id)
  const weekly = day.weekly.find((w) => w.result.goal.id === goal.id)
  const value = rule.period === 'week' ? (weekly?.contribution?.value ?? 0) : (daily?.value ?? 0)
  const ratio = rule.period === 'week' ? (weekly?.result.ratio ?? 0) : (daily?.ratio ?? 0)
  const done = rule.period === 'week' ? !!weekly?.result.done : !!daily?.done && !daily.skipped
  const skipped = !!daily?.skipped
  const scheduled = !!daily?.scheduled
  const active = isActiveOn(goal, date)
  const color = colorVar(goal.color)

  const ringLabel =
    rule.period === 'week'
      ? `${formatValue(goal, rule.metric, weekly?.result.value ?? 0)} de ${formatValue(goal, rule.metric, rule.target)}`
      : rule.metric === 'check'
        ? done
          ? 'Feito'
          : 'Pendente'
        : `${formatValue(goal, rule.metric, value)} de ${formatValue(goal, rule.metric, rule.target)}`

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 rounded-2xl bg-surface-2 p-4">
        <ProgressRing value={ratio} size={84} stroke={8} color={done ? 'var(--success)' : color} label={`Progresso: ${formatPercent(ratio)}`}>
          <span className="text-lg font-extrabold">{formatPercent(Math.min(ratio, 9.99))}</span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-muted">{rule.period === 'week' ? 'Progresso da semana' : 'Progresso do dia'}</p>
          <p className="mt-0.5 text-lg font-bold leading-tight">{ringLabel}</p>
          <p className="mt-1 text-xs font-semibold text-xp-text">
            {done ? 'Concluída — ' : 'Vale '}
            {goalBaseXp(rule)} XP{rule.period === 'week' ? ' na semana' : ''}
          </p>
        </div>
      </div>

      {!active ? (
        <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted">Esta meta não estava ativa nesta data.</p>
      ) : skipped ? null : (
        <section aria-label="Registrar progresso" className="space-y-3">
          <p className="text-[13px] font-semibold">
            {rule.period === 'week' ? `Registro de ${relativeDay(date, engine.today).toLowerCase()}` : 'Registrar'}
          </p>
          {rule.metric === 'check' ? (
            <div className="flex items-center gap-3">
              <CheckButton goal={goal} date={date} checked={value > 0} size="lg" />
              <p className="text-sm text-muted">{value > 0 ? 'Marcado como feito. Toque para desfazer.' : 'Toque para marcar como feito.'}</p>
            </div>
          ) : rule.metric === 'count' ? (
            <div className="flex flex-wrap items-center gap-3">
              <Stepper goal={goal} date={date} value={value} />
              <ExactValue key={`${goal.id}:${date}:${value}`} goalId={goal.id} date={date} value={value} unit={goal.unit || 'unidades'} />
            </div>
          ) : rule.metric === 'time' ? (
            <div className="flex flex-wrap items-center gap-3">
              <TimeControl goal={goal} date={date} />
              <ExactValue key={`${goal.id}:${date}:${value}`} goalId={goal.id} date={date} value={value} unit="minutos" hint={formatMinutes(value)} />
            </div>
          ) : (
            <div className="-mt-3">
              <ChecklistItems goal={goal} date={date} />
            </div>
          )}
        </section>
      )}

      {rule.period === 'day' && scheduled && !day.rest ? (
        <label className="flex items-start justify-between gap-4 rounded-2xl border border-border p-4">
          <span>
            <span className="block text-sm font-semibold">Pular este dia</span>
            <span className="mt-0.5 block text-[13px] text-muted">
              Para imprevistos (doença, viagem). A meta não conta no dia e não quebra sua ofensiva.
            </span>
          </span>
          <Switch checked={skipped} onCheckedChange={(v) => setSkipped(goal.id, date, v)} aria-label="Pular este dia" />
        </label>
      ) : null}

      {goal.why ? (
        <blockquote className="flex gap-3 rounded-2xl border border-border p-4 text-sm">
          <Quote className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
          <span className="italic text-muted">{goal.why}</span>
        </blockquote>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => openEditGoal(goal.id)}>
          <Pencil className="size-4" aria-hidden /> Editar meta
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            close()
            navigate(`/metas/${goal.id}`)
          }}
        >
          <ChartColumn className="size-4" aria-hidden /> Estatísticas
        </Button>
      </div>
    </div>
  )
}

function ExactValue({ goalId, date, value, unit, hint }: { goalId: string; date: string; value: number; unit: string; hint?: string }) {
  const logAction = useLogAction()
  const setValue = useAppStore((s) => s.setValue)
  // o componente é remontado (key) quando o valor salvo muda
  const [draft, setDraft] = useState(String(value))

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = Math.max(0, Number(draft.replace(',', '.')) || 0)
    if (next === value) return
    logAction(date, goalId, e.currentTarget, () => setValue(goalId, date, next))
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="field h-10 w-28 pr-2"
          aria-label={`Valor exato em ${unit}`}
        />
      </div>
      <span className="text-[13px] text-muted">
        {unit}
        {hint ? ` (${hint})` : ''}
      </span>
      <Button type="submit" size="sm" variant="secondary" disabled={Number(draft) === value}>
        Definir
      </Button>
    </form>
  )
}
