import { Archive, ArchiveRestore, ChevronRight, Flame, Plus, Target } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { GOAL_TEMPLATES } from '@/domain/defaults'
import { getWeek, type Engine } from '@/domain/engine'
import { colorVar, currentRule, describeRule } from '@/domain/goals'
import { computeGoalStats, recentStatuses, type GoalDayStatus } from '@/domain/summary'
import type { Goal } from '@/domain/types'
import { addDays, startOfWeek } from '@/lib/date'
import { formatDateMedium, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useFx } from '@/store/fxStore'
import { useUi } from '@/store/uiStore'
import { Button } from '@/components/ui/Button'
import { EmptyState, Meter } from '@/components/ui/progress'
import { GoalIcon } from '@/components/goals/GoalIcon'
import { AppIcon } from '@/lib/icons'

export default function GoalsPage() {
  const engine = useEngine()
  const goals = useAppStore((s) => s.goals)
  const areas = useAppStore((s) => s.areas)
  const openNewGoal = useUi((s) => s.openNewGoal)
  const [area, setArea] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  const active = useMemo(() => goals.filter((g) => g.archivedAt === null).sort((a, b) => a.order - b.order), [goals])
  const archived = useMemo(() => goals.filter((g) => g.archivedAt !== null), [goals])
  const list = (showArchived ? archived : active).filter((g) => !area || g.areaId === area)
  const daily = list.filter((g) => currentRule(g).period === 'day')
  const weekly = list.filter((g) => currentRule(g).period === 'week')
  const usedAreas = areas.filter((a) => active.some((g) => g.areaId === a.id))

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Metas</h1>
          <p className="mt-0.5 text-sm text-muted">
            {active.length} ativas · {active.filter((g) => currentRule(g).period === 'day').length} diárias,{' '}
            {active.filter((g) => currentRule(g).period === 'week').length} semanais
          </p>
        </div>
        <Button onClick={() => openNewGoal()}>
          <Plus className="size-4" aria-hidden /> Nova meta
        </Button>
      </header>

      {active.length || archived.length ? (
        <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <FilterChip active={!area} onClick={() => setArea(null)}>
            Todas
          </FilterChip>
          {usedAreas.map((a) => (
            <FilterChip key={a.id} active={area === a.id} onClick={() => setArea(area === a.id ? null : a.id)}>
              <AppIcon name={a.icon} fallback="sparkles" className="size-3.5" /> {a.name}
            </FilterChip>
          ))}
          {archived.length ? (
            <button
              onClick={() => setShowArchived((v) => !v)}
              aria-pressed={showArchived}
              className={cn(
                'ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muted transition-colors hover:bg-surface-2',
                showArchived && 'bg-surface-2 text-fg',
              )}
            >
              <Archive className="size-4" aria-hidden /> Arquivadas ({archived.length})
            </button>
          ) : null}
        </div>
      ) : null}

      {!active.length && !showArchived ? (
        <div className="card">
          <EmptyState
            icon={<Target />}
            title="Nenhuma meta ainda"
            description="Comece com um modelo pronto ou crie a sua do zero. Você pode medir por check, quantidade, tempo ou checklist."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {GOAL_TEMPLATES.slice(0, 4).map((t) => (
                  <Button key={t.key} variant="outline" size="sm" onClick={() => openNewGoal(t.input)}>
                    <AppIcon name={t.input.icon} className="size-3.5" /> {t.input.title}
                  </Button>
                ))}
              </div>
            }
          />
        </div>
      ) : null}

      {showArchived ? (
        <GoalGroup title="Arquivadas" goals={list} engine={engine} archived />
      ) : (
        <>
          {daily.length ? <GoalGroup title="Diárias" goals={daily} engine={engine} /> : null}
          {weekly.length ? <GoalGroup title="Semanais" goals={weekly} engine={engine} /> : null}
        </>
      )}
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-semibold transition-colors',
        active ? 'border-transparent bg-primary text-primary-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

function GoalGroup({ title, goals, engine, archived = false }: { title: string; goals: Goal[]; engine: Engine; archived?: boolean }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-[15px] font-bold tracking-tight">
        {title} <span className="text-[13px] font-semibold text-muted">{goals.length}</span>
      </h2>
      <ul className="card divide-y divide-border overflow-hidden">
        {goals.map((g) => (
          <GoalRow key={g.id} goal={g} engine={engine} archived={archived} />
        ))}
      </ul>
    </section>
  )
}

const DOT_CLASS: Record<GoalDayStatus, string> = {
  done: '',
  bonus: '',
  partial: '',
  missed: 'bg-surface-3',
  pending: 'border border-dashed border-border-strong',
  skipped: 'border border-border-strong',
  rest: 'border border-border-strong',
  off: 'bg-transparent',
}

function GoalRow({ goal, engine, archived }: { goal: Goal; engine: Engine; archived: boolean }) {
  const areas = useAppStore((s) => s.areas)
  const restoreGoal = useAppStore((s) => s.restoreGoal)
  const toast = useFx((s) => s.toast)
  const stats = useMemo(() => computeGoalStats(engine, goal), [engine, goal])
  const rule = currentRule(goal)
  const area = areas.find((a) => a.id === goal.areaId)
  const color = colorVar(goal.color)

  const dots =
    rule.period === 'day'
      ? recentStatuses(engine, goal, 14).map((h) => ({ key: h.date, status: h.status, ratio: h.ratio, label: `${formatDateMedium(h.date)}: ${statusLabel(h.status)}` }))
      : Array.from({ length: 8 }, (_, i) => {
          const ws = addDays(startOfWeek(engine.today, engine.input.weekStartsOn), (i - 7) * 7)
          const w = getWeek(engine, ws).find((r) => r.goal.id === goal.id)
          const status: GoalDayStatus = !w ? 'off' : w.done ? 'done' : ws === startOfWeek(engine.today, engine.input.weekStartsOn) ? 'pending' : w.value > 0 ? 'partial' : 'missed'
          return { key: ws, status, ratio: w?.ratio ?? 0, label: `Semana de ${formatDateMedium(ws)}: ${w ? formatPercent(w.ratio) : 'sem dados'}` }
        })

  return (
    <li className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
      <Link to={`/metas/${goal.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl sm:gap-4">
        <GoalIcon icon={goal.icon} color={goal.color} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{goal.title}</p>
          <p className="truncate text-[13px] text-muted">
            {describeRule(goal, rule)}
            {area ? ` · ${area.name}` : ''}
          </p>
          <div className="mt-2 hidden items-center gap-[3px] sm:flex" aria-label={rule.period === 'day' ? 'Últimos 14 dias' : 'Últimas 8 semanas'} role="img">
            {dots.map((d) => (
              <span
                key={d.key}
                title={d.label}
                className={cn('size-2.5 rounded-[3px]', DOT_CLASS[d.status])}
                style={
                  d.status === 'done' || d.status === 'bonus'
                    ? { backgroundColor: color }
                    : d.status === 'partial'
                      ? { backgroundColor: `color-mix(in oklab, ${color} 40%, var(--surface))` }
                      : undefined
                }
              />
            ))}
          </div>
        </div>
      </Link>
      {archived ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            restoreGoal(goal.id)
            toast({ title: 'Meta restaurada', description: goal.title, icon: goal.icon })
          }}
        >
          <ArchiveRestore className="size-4" aria-hidden /> Restaurar
        </Button>
      ) : (
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <span className="hidden items-center gap-1 text-sm font-bold tabular-nums xs:inline-flex" title={`Ofensiva: ${stats.currentStreak} ${stats.unit}`}>
            <Flame className={cn('size-4', stats.currentStreak > 0 ? 'fill-brand text-brand' : 'text-subtle')} aria-hidden />
            {stats.currentStreak}
          </span>
          <div className="w-20 sm:w-28">
            <p className="mb-1 text-right text-xs font-semibold tabular-nums">{stats.rate === null ? '—' : formatPercent(stats.rate)}</p>
            <Meter value={stats.rate ?? 0} color={color} height={5} label={`Taxa de conclusão ${stats.rateLabel}`} />
          </div>
          <Link to={`/metas/${goal.id}`} aria-label={`Abrir ${goal.title}`} className="hidden text-subtle hover:text-fg sm:block">
            <ChevronRight className="size-5" />
          </Link>
        </div>
      )}
    </li>
  )
}

function statusLabel(status: GoalDayStatus): string {
  switch (status) {
    case 'done':
      return 'concluída'
    case 'bonus':
      return 'feita fora da agenda'
    case 'partial':
      return 'parcial'
    case 'missed':
      return 'não feita'
    case 'pending':
      return 'pendente'
    case 'skipped':
      return 'pulada'
    case 'rest':
      return 'folga'
    default:
      return 'fora da agenda'
  }
}
