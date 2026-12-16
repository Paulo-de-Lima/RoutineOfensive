import { BedDouble, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { GOAL_TEMPLATES } from '@/domain/defaults'
import { getDay, type GoalDayResult } from '@/domain/engine'
import { isActiveOn, ruleAt } from '@/domain/goals'
import { quickGoalStreak } from '@/domain/summary'
import { addDays, isValidKey, type DateKey } from '@/lib/date'
import { formatDateLong, greeting, relativeDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useUi } from '@/store/uiStore'
import { DayJournal } from '@/components/day/DayJournal'
import { DaySummary } from '@/components/day/DaySummary'
import { StreakCard } from '@/components/gamification/StreakCard'
import { GoalCard } from '@/components/goals/GoalCard'
import { TaskComposer } from '@/components/tasks/TaskComposer'
import { TaskRow } from '@/components/tasks/TaskRow'
import { Button } from '@/components/ui/Button'
import { SectionTitle } from '@/components/ui/controls'
import { EmptyState } from '@/components/ui/progress'
import { AppIcon } from '@/lib/icons'
import { JourneyCard } from '@/components/story/JourneyCard'

export default function TodayPage() {
  const engine = useEngine()
  const today = engine.today
  const [params, setParams] = useSearchParams()
  const param = params.get('dia')
  const date: DateKey = param && isValidKey(param) && param <= today ? param : today
  const isToday = date === today
  const day = getDay(engine, date)
  const goals = useAppStore((s) => s.goals)
  const name = useAppStore((s) => s.settings.name)
  const openNewGoal = useUi((s) => s.openNewGoal)

  const setDate = (next: DateKey) => {
    if (next >= today) setParams({}, { replace: true })
    else setParams({ dia: next }, { replace: true })
  }

  const activeGoals = useMemo(() => goals.filter((g) => g.archivedAt === null), [goals])
  const hasAnyGoal = activeGoals.length > 0

  const streakOf = useMemo(() => {
    const map = new Map<string, number>()
    for (const g of activeGoals) map.set(g.id, quickGoalStreak(engine, g).count)
    return map
  }, [engine, activeGoals])

  // Metas diárias fora da agenda do dia (podem ser registradas como bônus).
  const offSchedule: GoalDayResult[] = useMemo(() => {
    const out: GoalDayResult[] = []
    for (const goal of [...goals].sort((a, b) => a.order - b.order)) {
      if (!isActiveOn(goal, date)) continue
      const rule = ruleAt(goal, date)
      if (rule.period !== 'day' || day.dailies.some((d) => d.goal.id === goal.id)) continue
      const logged = day.extras.find((d) => d.goal.id === goal.id)
      out.push(
        logged ?? { goal, rule, date, value: 0, target: rule.target, ratio: 0, done: false, skipped: false, scheduled: false, xp: 0 },
      )
    }
    return out
  }, [goals, date, day])

  const dailies = [...day.dailies].sort((a, b) => a.goal.order - b.goal.order)
  const weekly = [...day.weekly].sort((a, b) => a.result.goal.order - b.result.goal.order)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_368px]">
      <div className="min-w-0 space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-muted">{formatDateLong(date)}</p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-[28px]">
              {isToday ? `${greeting()}${name ? `, ${name}` : ''}` : `Registrando: ${relativeDay(date, today).toLowerCase()}`}
            </h1>
          </div>
          <DateNav date={date} today={today} onChange={setDate} />
        </header>

        {!isToday ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border-strong px-4 py-3 text-sm">
            <span className="text-muted">Você está vendo um dia anterior. Esqueceu de marcar algo? Pode registrar aqui.</span>
            <Button size="sm" variant="secondary" onClick={() => setDate(today)}>
              Voltar para hoje
            </Button>
          </div>
        ) : null}

        <DaySummary day={day} compact className="lg:hidden" />

        {day.rest ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
            <BedDouble className="size-5 shrink-0 text-muted" aria-hidden />
            <span>
              <span className="font-semibold">Dia de folga.</span> <span className="text-muted">Nada é obrigatório e sua ofensiva está protegida.</span>
            </span>
          </div>
        ) : null}

        {!hasAnyGoal ? (
          <FirstGoalPrompt />
        ) : (
          <>
            <section aria-labelledby="dailies-title">
              <SectionTitle
                action={
                  <Button variant="ghost" size="sm" onClick={() => openNewGoal()}>
                    <Plus className="size-4" aria-hidden /> Nova meta
                  </Button>
                }
              >
                <span id="dailies-title">
                  Metas do dia{' '}
                  {day.dailies.length ? (
                    <span className="ml-1 text-[13px] font-semibold tabular-nums text-muted">
                      {day.completed}/{day.required}
                    </span>
                  ) : null}
                </span>
              </SectionTitle>
              {dailies.length ? (
                <div className="grid gap-2.5">
                  {dailies.map((r) => (
                    <GoalCard key={r.goal.id} entry={{ kind: 'day', result: r }} date={date} streak={streakOf.get(r.goal.id)} />
                  ))}
                </div>
              ) : (
                <div className="card">
                  <EmptyState
                    icon={<Sparkles />}
                    title="Nenhuma meta diária agendada"
                    description={weekly.length ? 'Que tal avançar nas metas da semana ou riscar umas tarefas?' : 'Crie uma meta ou aproveite o dia livre.'}
                  />
                </div>
              )}
            </section>

            {weekly.length ? (
              <section aria-labelledby="weekly-title">
                <SectionTitle>
                  <span id="weekly-title">Metas da semana</span>
                </SectionTitle>
                <div className="grid gap-2.5">
                  {weekly.map((w) => (
                    <GoalCard key={w.result.goal.id} entry={{ kind: 'week', on: w }} date={date} streak={streakOf.get(w.result.goal.id)} />
                  ))}
                </div>
              </section>
            ) : null}

            {offSchedule.length ? <OffSchedule items={offSchedule} date={date} /> : null}
          </>
        )}
      </div>

      <aside className="stagger min-w-0 space-y-6" aria-label="Painel do dia">
        <DaySummary day={day} className="hidden lg:block" />
        <StreakCard />
        <JourneyCard />
        <TasksPanel date={date} isToday={isToday} />
        <section className="card p-4 sm:p-5" aria-labelledby="journal-title">
          <h2 id="journal-title" className="mb-3 text-[15px] font-bold tracking-tight">
            Diário {isToday ? 'de hoje' : `de ${relativeDay(date, today).toLowerCase()}`}
          </h2>
          <DayJournal date={date} />
        </section>
      </aside>
    </div>
  )
}

function DateNav({ date, today, onChange }: { date: DateKey; today: DateKey; onChange: (d: DateKey) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-card">
      <Button variant="ghost" size="icon-sm" aria-label="Dia anterior" onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeft className="size-4" />
      </Button>
      <button
        onClick={() => onChange(today)}
        className="h-8 min-w-24 rounded-lg px-2 text-[13px] font-bold transition-colors hover:bg-surface-2"
        aria-label="Ir para hoje"
      >
        {relativeDay(date, today)}
      </button>
      <Button variant="ghost" size="icon-sm" aria-label="Próximo dia" disabled={date >= today} onClick={() => onChange(addDays(date, 1))}>
        <ChevronRight className="size-4" />
      </Button>
      <div className="relative">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Escolher data"
          onClick={() => {
            const el = inputRef.current
            if (!el) return
            if (typeof el.showPicker === 'function') el.showPicker()
            else el.focus()
          }}
        >
          <CalendarDays className="size-4" />
        </Button>
        <input
          ref={inputRef}
          type="date"
          max={today}
          value={date}
          onChange={(e) => isValidKey(e.target.value) && onChange(e.target.value)}
          className="pointer-events-none absolute inset-0 opacity-0"
          tabIndex={-1}
          aria-hidden
        />
      </div>
    </div>
  )
}

function OffSchedule({ items, date }: { items: GoalDayResult[]; date: DateKey }) {
  const [open, setOpen] = useState(items.some((i) => i.value > 0))
  return (
    <section>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mb-3 flex w-full items-center justify-between gap-3 rounded-xl text-left"
      >
        <span className="text-[15px] font-bold tracking-tight">
          Fora da agenda de hoje <span className="text-[13px] font-semibold text-muted">({items.length})</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
          Registrar como bônus <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
        </span>
      </button>
      {open ? (
        <div className="grid gap-2.5">
          {items.map((r) => (
            <GoalCard key={r.goal.id} entry={{ kind: 'day', result: r }} date={date} />
          ))}
        </div>
      ) : null}
    </section>
  )
}

function TasksPanel({ date, isToday }: { date: DateKey; isToday: boolean }) {
  const tasks = useAppStore((s) => s.tasks)
  const areas = useAppStore((s) => s.areas)
  const today = useEngine().today
  const visible = useMemo(() => {
    if (!isToday) return tasks.filter((t) => t.done && t.doneOn === date)
    const open = tasks
      .filter((t) => !t.done && t.due !== null && t.due <= today)
      .sort((a, b) => (a.due ?? '').localeCompare(b.due ?? '') || b.priority - a.priority)
    const doneToday = tasks.filter((t) => t.done && t.doneOn === today)
    return [...open, ...doneToday]
  }, [tasks, date, isToday, today])
  const pendingCount = visible.filter((t) => !t.done).length
  const shown = visible.slice(0, 8)

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="tasks-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="tasks-title" className="text-[15px] font-bold tracking-tight">
          {isToday ? 'Tarefas de hoje' : 'Tarefas concluídas no dia'}
          {isToday && pendingCount ? <span className="ml-1.5 text-[13px] font-semibold text-muted">{pendingCount}</span> : null}
        </h2>
        <Link to="/tarefas" className="text-[13px] font-semibold text-muted hover:text-fg">
          Ver todas
        </Link>
      </div>
      {isToday ? <TaskComposer defaultDue="today" className="mb-2" /> : null}
      {shown.length ? (
        <ul className="-mx-2">
          {shown.map((t) => (
            <TaskRow key={t.id} task={t} today={today} area={areas.find((a) => a.id === t.areaId)} compact />
          ))}
        </ul>
      ) : (
        <p className="py-3 text-center text-[13px] text-muted">
          {isToday ? 'Nada pendente para hoje. Adicione algo acima.' : 'Nenhuma tarefa concluída neste dia.'}
        </p>
      )}
      {visible.length > shown.length ? (
        <Link to="/tarefas" className="mt-1 block text-center text-[13px] font-semibold text-muted hover:text-fg">
          +{visible.length - shown.length} tarefas
        </Link>
      ) : null}
    </section>
  )
}

function FirstGoalPrompt() {
  const openNewGoal = useUi((s) => s.openNewGoal)
  const picks = GOAL_TEMPLATES.slice(0, 6)
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-bold tracking-tight">Crie sua primeira meta</h2>
      <p className="mt-1 text-sm text-muted">Escolha um modelo para começar rápido ou crie uma do zero. Tudo pode ser ajustado depois.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {picks.map((t) => (
          <button
            key={t.key}
            onClick={() => openNewGoal(t.input)}
            className="flex items-center gap-3 rounded-xl border border-border p-3 text-left transition-colors hover:bg-surface-2"
          >
            <span className="text-2xl" aria-hidden>
              <AppIcon name={t.input.icon} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{t.input.title}</span>
              <span className="block text-xs text-muted">{t.hint}</span>
            </span>
          </button>
        ))}
      </div>
      <Button className="mt-4" onClick={() => openNewGoal()}>
        <Plus className="size-4" aria-hidden /> Criar do zero
      </Button>
    </section>
  )
}
