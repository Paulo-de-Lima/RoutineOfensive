import { Archive, ArchiveRestore, ArrowDown, ArrowLeft, ArrowUp, Award, Ellipsis, Flame, Pencil, Quote, Sigma, Target, Trash2 } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getWeek } from '@/domain/engine'
import { colorVar, currentRule, describeRule, formatValue, ruleAt } from '@/domain/goals'
import { computeGoalStats, goalDayStatus, levelFromRatio, type GoalDayStatus, type HeatCell } from '@/domain/summary'
import { addDays, parseKey, startOfWeek } from '@/lib/date'
import { formatDateFull, formatDateMedium, formatDateShort, formatMinutes, formatNumber, formatPercent, relativeDay, WEEKDAYS_LETTER, WEEKDAYS_SHORT } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useFx } from '@/store/fxStore'
import { useUi } from '@/store/uiStore'
import { ChartCard, DataTable } from '@/components/charts/ChartCard'
import { ColumnChart, niceScale, type ColumnDatum } from '@/components/charts/ColumnChart'
import { Heatmap } from '@/components/charts/Heatmap'
import { StatTile } from '@/components/charts/StatTile'
import { GoalIcon } from '@/components/goals/GoalIcon'
import { Button, buttonClass } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/progress'

const STATUS_TEXT: Record<GoalDayStatus, string> = {
  done: 'Concluída',
  bonus: 'Bônus (fora da agenda)',
  partial: 'Parcial',
  missed: 'Não feita',
  pending: 'Pendente',
  skipped: 'Pulada',
  rest: 'Folga',
  off: '—',
}

const menuItem =
  'flex h-9 cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium outline-none data-[highlighted]:bg-surface-2 [&_svg]:size-4'

export default function GoalDetailPage() {
  const { id } = useParams()
  const engine = useEngine()
  const navigate = useNavigate()
  const goal = useAppStore((s) => s.goals.find((g) => g.id === id))
  const areas = useAppStore((s) => s.areas)
  const archiveGoal = useAppStore((s) => s.archiveGoal)
  const restoreGoal = useAppStore((s) => s.restoreGoal)
  const deleteGoal = useAppStore((s) => s.deleteGoal)
  const moveGoal = useAppStore((s) => s.moveGoal)
  const openEditGoal = useUi((s) => s.openEditGoal)
  const toast = useFx((s) => s.toast)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [historyRows, setHistoryRows] = useState(10)
  const stats = useMemo(() => (goal ? computeGoalStats(engine, goal) : null), [engine, goal])
  const chart = useChartData(id ?? '')

  if (!goal || !stats) {
    return (
      <div className="card mx-auto mt-6 max-w-lg">
        <EmptyState
          icon={<Target />}
          title="Meta não encontrada"
          description="Ela pode ter sido excluída."
          action={
            <Link to="/metas" className={buttonClass('primary')}>
              Ver metas
            </Link>
          }
        />
      </div>
    )
  }

  const rule = currentRule(goal)
  const color = colorVar(goal.color)
  const area = areas.find((a) => a.id === goal.areaId)
  const weekly = rule.period === 'week'
  const totalText =
    rule.metric === 'time'
      ? formatMinutes(stats.total)
      : rule.metric === 'check'
        ? `${formatNumber(stats.total)} ${stats.total === 1 ? 'vez' : 'vezes'}`
        : formatValue(goal, rule.metric, stats.total)

  const heatCell = (date: string): HeatCell => {
    if (date > engine.today) return { date, level: null, kind: 'future', label: '' }
    if (date < goal.createdAt) return { date, level: null, kind: 'before', label: '' }
    const e = goalDayStatus(engine, goal, date)
    const r = ruleAt(goal, date)
    const valueText = formatValue(goal, r.metric, e.value)
    switch (e.status) {
      case 'rest':
      case 'skipped':
        return { date, level: null, kind: 'rest', label: STATUS_TEXT[e.status] }
      case 'off':
        return e.value > 0 ? { date, level: 3, kind: 'value', label: valueText } : { date, level: null, kind: 'empty', label: 'Fora da agenda' }
      case 'pending':
      case 'missed':
        return { date, level: 0, kind: 'value', label: STATUS_TEXT[e.status] }
      default:
        if (r.period === 'week') return { date, level: e.value > 0 ? 3 : 0, kind: 'value', label: valueText }
        return { date, level: levelFromRatio(e.ratio), kind: 'value', label: `${STATUS_TEXT[e.status]} · ${valueText}` }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/metas" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-fg">
          <ArrowLeft className="size-4" aria-hidden /> Metas
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEditGoal(goal.id)}>
            <Pencil className="size-4" aria-hidden /> Editar
          </Button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="Mais ações">
                <Ellipsis className="size-4" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-48 origin-(--radix-dropdown-menu-content-transform-origin) animate-pop-in rounded-xl border border-border bg-surface p-1 shadow-pop outline-none">
                <DropdownMenu.Item className={menuItem} onSelect={() => moveGoal(goal.id, -1)}>
                  <ArrowUp aria-hidden /> Mover para cima
                </DropdownMenu.Item>
                <DropdownMenu.Item className={menuItem} onSelect={() => moveGoal(goal.id, 1)}>
                  <ArrowDown aria-hidden /> Mover para baixo
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                {goal.archivedAt ? (
                  <DropdownMenu.Item className={menuItem} onSelect={() => restoreGoal(goal.id)}>
                    <ArchiveRestore aria-hidden /> Restaurar
                  </DropdownMenu.Item>
                ) : (
                  <DropdownMenu.Item
                    className={menuItem}
                    onSelect={() => {
                      archiveGoal(goal.id)
                      toast({ title: 'Meta arquivada', description: 'O histórico e o XP continuam guardados.', icon: 'archive' })
                    }}
                  >
                    <Archive aria-hidden /> Arquivar
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Item className={cn(menuItem, 'text-danger-text')} onSelect={() => setConfirmDelete(true)}>
                  <Trash2 aria-hidden /> Excluir
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      <header className="flex items-start gap-4">
        <GoalIcon icon={goal.icon} color={goal.color} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">{goal.title}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {describeRule(goal, rule)}
            {area ? ` · ${area.name}` : ''}
          </p>
          <p className="mt-1 text-xs text-subtle">
            Criada em {formatDateFull(goal.createdAt)}
            {goal.archivedAt ? ` · arquivada em ${formatDateFull(goal.archivedAt)}` : ''}
          </p>
        </div>
      </header>

      {goal.why ? (
        <blockquote className="card flex gap-3 p-4 text-[15px]">
          <Quote className="mt-0.5 size-5 shrink-0" style={{ color }} aria-hidden />
          <span className="italic">{goal.why}</span>
        </blockquote>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Ofensiva atual"
          icon={<Flame className="text-brand" />}
          value={`${stats.currentStreak} ${stats.currentStreak === 1 ? stats.unit.slice(0, -1) : stats.unit}`}
          hint={weekly ? 'semanas seguidas no alvo' : 'dias agendados seguidos'}
        />
        <StatTile label="Recorde" icon={<Award className="text-coin" />} value={`${stats.bestStreak} ${stats.unit}`} hint="maior sequência" />
        <StatTile
          label="Taxa de conclusão"
          icon={<Target style={{ color }} />}
          value={stats.rate === null ? '—' : formatPercent(stats.rate)}
          hint={stats.rateLabel}
        />
        <StatTile label="Total registrado" icon={<Sigma className="text-muted" />} value={totalText} hint={`${stats.completions} ${weekly ? 'semanas no alvo' : 'conclusões'}`} />
      </div>

      {chart ? (
        <ChartCard
          title={chart.title}
          subtitle={chart.subtitle}
          table={<DataTable head={['Período', 'Valor', 'Alvo']} rows={chart.data.map((d) => [`${d.label} ${d.sublabel ?? ''}`, d.value === null ? '—' : d.valueLabel, chart.targetLabel])} />}
        >
          <ColumnChart data={chart.data} max={chart.max} ticks={chart.ticks} tickFormat={chart.tickFormat} color={color} reference={chart.reference} ariaLabel={chart.title} />
        </ChartCard>
      ) : null}

      <ChartCard title="Calendário" subtitle={`Intensidade do progresso dia a dia · desde ${formatDateFull(goal.createdAt)}`}>
        <Heatmap
          today={engine.today}
          weekStartsOn={engine.input.weekStartsOn}
          since={goal.createdAt}
          cell={heatCell}
          color={color}
          ariaLabel={`Calendário de ${goal.title}`}
        />
      </ChartCard>

      <section className="card p-4 sm:p-5" aria-labelledby="history-title">
        <h2 id="history-title" className="mb-3 text-[15px] font-bold tracking-tight">
          Histórico recente
        </h2>
        {stats.history.length ? (
          <div className="overflow-x-auto">
            <DataTable
              compact
              head={['Dia', 'Registro', 'Situação']}
              rows={[...stats.history]
                .reverse()
                .slice(0, historyRows)
                .map((h) => [
                  relativeDay(h.date, engine.today),
                  formatValue(goal, ruleAt(goal, h.date).metric, h.value),
                  <span key={h.date} className={cn('font-semibold', h.status === 'done' && 'text-success-text', h.status === 'missed' && 'text-danger-text')}>
                    {STATUS_TEXT[h.status]}
                  </span>,
                ])}
            />
            {stats.history.length > historyRows && historyRows < 60 ? (
              <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setHistoryRows((n) => n + 20)}>
                Mostrar mais
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted">Ainda não há registros. Que tal começar hoje?</p>
        )}
      </section>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        tone="danger"
        title="Excluir meta?"
        description="Todo o histórico desta meta e o XP ganho com ela serão apagados. Se quiser só tirá-la da rotina, prefira arquivar."
        confirmLabel="Excluir definitivamente"
        onConfirm={() => {
          deleteGoal(goal.id)
          navigate('/metas', { replace: true })
          toast({ title: 'Meta excluída', description: goal.title, icon: 'trash' })
        }}
      />
    </div>
  )
}

/** Dados do gráfico de colunas: últimos 14 dias (quantidade/tempo) ou 8 semanas (semanais). */
function useChartData(goalId: string) {
  const engine = useEngine()
  const goal = useAppStore((s) => s.goals.find((g) => g.id === goalId))
  return useMemo(() => {
    if (!goal) return null
    const rule = currentRule(goal)
    if (rule.period === 'week') {
      const current = startOfWeek(engine.today, engine.input.weekStartsOn)
      const data: ColumnDatum[] = Array.from({ length: 8 }, (_, i) => {
        const ws = addDays(current, (i - 7) * 7)
        const w = getWeek(engine, ws).find((r) => r.goal.id === goal.id)
        return {
          key: ws,
          label: formatDateShort(ws),
          sublabel: i === 7 ? 'atual' : undefined,
          value: w ? Math.round(w.ratio * 100) : null,
          valueLabel: w ? formatPercent(w.ratio) : '—',
          details: w ? [`${formatValue(goal, w.rule.metric, w.value)} de ${formatValue(goal, w.rule.metric, w.target)}`] : undefined,
          strong: i === 7,
        }
      })
      const peak = Math.max(100, ...data.map((d) => d.value ?? 0))
      const { max, ticks } = niceScale(peak, 4)
      return {
        title: 'Últimas 8 semanas',
        subtitle: '% do alvo semanal atingido',
        data,
        max,
        ticks,
        tickFormat: (n: number) => `${n}%`,
        reference: { value: 100, label: 'Alvo' },
        targetLabel: '100%',
      }
    }
    if (rule.metric === 'check') return null
    const data: ColumnDatum[] = Array.from({ length: 14 }, (_, i) => {
      const date = addDays(engine.today, i - 13)
      const e = goalDayStatus(engine, goal, date)
      const r = ruleAt(goal, date)
      return {
        key: date,
        label: WEEKDAYS_SHORT[parseKey(date).getDay()],
        shortLabel: WEEKDAYS_LETTER[parseKey(date).getDay()],
        sublabel: String(parseKey(date).getDate()),
        value: e.status === 'off' && e.value === 0 ? 0 : e.value,
        valueLabel: formatValue(goal, r.metric, e.value),
        details: [formatDateMedium(date), STATUS_TEXT[e.status]],
        strong: date === engine.today,
      }
    })
    const { max, ticks } = niceScale(Math.max(rule.target, ...data.map((d) => d.value ?? 0)), 4)
    const unitFmt = (n: number) => (rule.metric === 'time' ? (n >= 60 ? `${Math.round((n / 60) * 10) / 10}h` : `${n}m`) : formatNumber(n))
    return {
      title: 'Últimos 14 dias',
      subtitle: rule.metric === 'time' ? 'Tempo registrado por dia' : `${goal.unit || 'Quantidade'} por dia`,
      data,
      max,
      ticks,
      tickFormat: unitFmt,
      reference: { value: rule.target, label: `Alvo ${formatValue(goal, rule.metric, rule.target)}` },
      targetLabel: formatValue(goal, rule.metric, rule.target),
    }
  }, [engine, goal])
}
