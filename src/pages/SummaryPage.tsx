import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  ListTodo,
  Lightbulb,
  Pencil,
  Star,
  Target,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getDay, type DayStats, type Engine } from '@/domain/engine'
import { colorVar, formatValue } from '@/domain/goals'
import { dayHeadline, delta, heatmapWeeks, type Insight, overallHeatCell, previousWeekForComparison, summarizeWeek, weekInsights, type WeekSummary } from '@/domain/summary'
import { addDays, diffDays, isValidKey, parseKey, startOfWeek, weekDates, type DateKey } from '@/lib/date'
import { formatDateFull, formatDateLong, formatDateShort, formatMinutes, formatNumber, formatPercent, formatWeekRange, relativeDay, WEEKDAYS_LETTER, WEEKDAYS_SHORT } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { ChartCard, DataTable } from '@/components/charts/ChartCard'
import { ColumnChart, niceScale, type ColumnDatum } from '@/components/charts/ColumnChart'
import { Heatmap } from '@/components/charts/Heatmap'
import { StatTile } from '@/components/charts/StatTile'
import { MoodIcon, MOODS } from '@/components/day/DayJournal'
import { GoalIcon } from '@/components/goals/GoalIcon'
import { Button, buttonClass } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/controls'
import { EmptyState, Meter } from '@/components/ui/progress'
import { AppIcon, type IconName } from '@/lib/icons'

type View = 'dia' | 'semana' | 'geral'

export default function SummaryPage() {
  const engine = useEngine()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('ver') === 'dia' ? 'dia' : params.get('ver') === 'geral' ? 'geral' : 'semana'
  const setView = (v: View) => setParams(v === 'semana' ? {} : { ver: v }, { replace: true })
  const hasData = useAppStore((s) => s.goals.length > 0 || s.tasks.length > 0)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Resumos</h1>
          <p className="mt-0.5 text-sm text-muted">Veja o que funcionou e onde ajustar.</p>
        </div>
        <Segmented
          ariaLabel="Período do resumo"
          value={view}
          onChange={setView}
          options={[
            { value: 'dia', label: 'Dia' },
            { value: 'semana', label: 'Semana' },
            { value: 'geral', label: 'Geral' },
          ]}
        />
      </header>

      {!hasData ? (
        <div className="card">
          <EmptyState
            icon={<TrendingUp />}
            title="Ainda não há dados"
            description="Crie metas e registre seu progresso — os resumos aparecem aqui automaticamente."
            action={
              <Link to="/metas" className={buttonClass('primary')}>
                Criar metas
              </Link>
            }
          />
        </div>
      ) : view === 'dia' ? (
        <DayView engine={engine} />
      ) : view === 'semana' ? (
        <WeekView engine={engine} />
      ) : (
        <OverallView engine={engine} />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Navegação                                                            */
/* ------------------------------------------------------------------ */

function PeriodNav({
  label,
  onPrev,
  onNext,
  nextDisabled,
  onReset,
  resetLabel,
  showReset,
}: {
  label: string
  onPrev: () => void
  onNext: () => void
  nextDisabled: boolean
  onReset: () => void
  resetLabel: string
  showReset: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-card">
        <Button variant="ghost" size="icon-sm" aria-label="Período anterior" onClick={onPrev}>
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-32 px-1 text-center text-[13px] font-bold" aria-live="polite">
          {label}
        </span>
        <Button variant="ghost" size="icon-sm" aria-label="Próximo período" disabled={nextDisabled} onClick={onNext}>
          <ChevronRight className="size-4" />
        </Button>
      </div>
      {showReset ? (
        <Button variant="ghost" size="sm" onClick={onReset}>
          {resetLabel}
        </Button>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Semana                                                               */
/* ------------------------------------------------------------------ */

type WeekMetric = 'progress' | 'xp' | 'minutes'

function WeekView({ engine }: { engine: Engine }) {
  const areas = useAppStore((s) => s.areas)
  const current = startOfWeek(engine.today, engine.input.weekStartsOn)
  const [params, setParams] = useSearchParams()
  const ref = params.get('semana')
  const weekStart = ref && isValidKey(ref) && ref <= current ? startOfWeek(ref, engine.input.weekStartsOn) : current
  const setWeek = (ws: DateKey) => setParams(ws >= current ? {} : { semana: ws }, { replace: true })
  const [metric, setMetric] = useState<WeekMetric>('progress')

  const week = useMemo(() => summarizeWeek(engine, weekStart, areas), [engine, weekStart, areas])
  const isCurrent = weekStart === current
  const prevStart = addDays(weekStart, -7)
  // Semana em andamento: compara com os mesmos dias da semana anterior (seg–qua com seg–qua).
  const { previous, partial } = useMemo(() => previousWeekForComparison(engine, weekStart, areas), [engine, weekStart, areas])
  const insights = useMemo(() => weekInsights(week, previous, partial), [week, previous, partial])
  const vs = partial ? 'vs mesmo período' : 'vs semana anterior'

  const ppDelta = week.progress !== null && previous?.progress != null ? Math.round((week.progress - previous.progress) * 100) : null

  return (
    <div className="space-y-6">
      <PeriodNav
        label={`${isCurrent ? 'Esta semana · ' : ''}${formatWeekRange(weekStart)}`}
        onPrev={() => setWeek(prevStart)}
        onNext={() => setWeek(addDays(weekStart, 7))}
        nextDisabled={isCurrent}
        onReset={() => setWeek(current)}
        resetLabel="Esta semana"
        showReset={!isCurrent}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Conclusão média"
          icon={<Target className="text-brand" />}
          value={week.progress === null ? '—' : formatPercent(week.progress)}
          deltaText={ppDelta === null ? undefined : `${ppDelta > 0 ? '+' : ''}${ppDelta} p.p.`}
          delta={ppDelta === null ? undefined : ppDelta / 100}
          deltaLabel={vs}
          hint={`${week.requiredDays} dias com metas`}
        />
        <StatTile
          label="XP ganho"
          icon={<Zap className="text-xp" />}
          value={formatNumber(week.xp)}
          delta={previous ? delta(week.xp, previous.xp) : undefined}
          deltaLabel={vs}
        />
        <StatTile
          label="Tempo investido"
          icon={<Clock3 className="text-[var(--cat-aqua)]" />}
          value={formatMinutes(week.minutes)}
          delta={previous ? delta(week.minutes, previous.minutes) : undefined}
          deltaLabel={vs}
          hint="em metas de tempo"
        />
        <StatTile
          label="Dias perfeitos"
          icon={<Star className="text-coin" />}
          value={`${week.perfectDays} de ${week.requiredDays || 0}`}
          deltaText={previous ? `${week.perfectDays - previous.perfectDays >= 0 ? '+' : ''}${week.perfectDays - previous.perfectDays}` : undefined}
          delta={previous ? Math.sign(week.perfectDays - previous.perfectDays) * 0.1 : undefined}
          deltaLabel={vs}
          hint={`${week.tasksDone} tarefas concluídas`}
        />
      </div>

      {insights.length ? <Insights items={insights} /> : null}

      <WeekChart week={week} metric={metric} onMetric={setMetric} today={engine.today} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <GoalsBreakdown week={week} />
        <div className="space-y-6">
          <AreasBreakdown week={week} />
          <MoodWeek week={week} engine={engine} />
        </div>
      </div>
    </div>
  )
}

function Insights({ items }: { items: Insight[] }) {
  const icon = (tone: Insight['tone']) =>
    tone === 'good' ? <Trophy className="text-coin" /> : tone === 'attention' ? <TriangleAlert className="text-brand" /> : <Lightbulb className="text-[var(--cat-blue)]" />
  return (
    <section aria-label="Destaques" className="grid gap-3 sm:grid-cols-2">
      {items.map((i) => (
        <article key={i.title} className="card flex gap-3 p-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 [&_svg]:size-[18px]" aria-hidden>
            {icon(i.tone)}
          </span>
          <div>
            <h3 className="text-[13px] font-bold">{i.title}</h3>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">{i.text}</p>
          </div>
        </article>
      ))}
    </section>
  )
}

function WeekChart({ week, metric, onMetric, today }: { week: WeekSummary; metric: WeekMetric; onMetric: (m: WeekMetric) => void; today: DateKey }) {
  const byDate = new Map(week.days.map((d) => [d.date, d]))
  const valueOf = (d: DayStats | undefined): number | null => {
    if (!d) return null
    if (metric === 'progress') return d.required ? Math.round(d.progress * 100) : 0
    if (metric === 'xp') return d.xp
    return d.minutes
  }
  const labelOf = (v: number | null) => (v === null ? '—' : metric === 'progress' ? `${v}%` : metric === 'xp' ? `${formatNumber(v)} XP` : formatMinutes(v))
  const data: ColumnDatum[] = week.dates.map((date) => {
    const d = byDate.get(date)
    const v = valueOf(d)
    return {
      key: date,
      label: WEEKDAYS_SHORT[parseKey(date).getDay()],
      shortLabel: WEEKDAYS_LETTER[parseKey(date).getDay()],
      sublabel: String(parseKey(date).getDate()),
      value: v,
      valueLabel: labelOf(v),
      details: d
        ? [
            d.required ? `${d.completed} de ${d.required} metas${d.perfect ? ' · perfeito' : ''}` : d.rest ? 'Dia de folga' : 'Sem metas agendadas',
            `${d.xp} XP · ${formatMinutes(d.minutes)}`,
          ]
        : ['Ainda não chegou'],
      strong: date === today,
    }
  })
  const values = data.map((d) => d.value).filter((v): v is number => v !== null)
  const peak = metric === 'progress' ? 100 : Math.max(0, ...values)
  const { max, ticks } = niceScale(peak || (metric === 'minutes' ? 60 : 50), metric === 'progress' ? 4 : 3)
  const counted = metric === 'progress' ? week.days.filter((d) => d.required > 0).map((d) => Math.round(d.progress * 100)) : values
  const avg = counted.length ? counted.reduce((a, b) => a + b, 0) / counted.length : 0
  const tickFormat = (n: number) => (metric === 'progress' ? `${n}%` : metric === 'minutes' ? (n >= 60 ? `${Math.round((n / 60) * 10) / 10}h` : `${n}m`) : formatNumber(n))

  return (
    <ChartCard
      title="Dia a dia"
      subtitle={metric === 'progress' ? 'Conclusão das metas diárias (%)' : metric === 'xp' ? 'XP ganho por dia' : 'Tempo registrado por dia'}
      controls={
        <Segmented
          size="sm"
          ariaLabel="Métrica do gráfico"
          value={metric}
          onChange={onMetric}
          options={[
            { value: 'progress', label: 'Conclusão' },
            { value: 'xp', label: 'XP' },
            { value: 'minutes', label: 'Tempo' },
          ]}
        />
      }
      table={
        <DataTable
          head={['Dia', 'Conclusão', 'Metas', 'XP', 'Tempo', 'Tarefas']}
          rows={week.dates.map((date) => {
            const d = byDate.get(date)
            return [
              `${WEEKDAYS_SHORT[parseKey(date).getDay()]} ${formatDateShort(date)}`,
              d ? (d.required ? formatPercent(d.progress) : '—') : '—',
              d ? `${d.completed}/${d.required}` : '—',
              d ? formatNumber(d.xp) : '—',
              d ? formatMinutes(d.minutes) : '—',
              d ? String(d.tasksDone) : '—',
            ]
          })}
        />
      }
    >
      <ColumnChart
        data={data}
        max={max}
        ticks={ticks}
        tickFormat={tickFormat}
        reference={avg > 0 ? { value: avg, label: `Média ${labelOf(Math.round(avg))}` } : null}
        ariaLabel="Gráfico de colunas da semana"
      />
    </ChartCard>
  )
}

function GoalsBreakdown({ week }: { week: WeekSummary }) {
  return (
    <section className="card p-4 sm:p-5" aria-labelledby="goals-week-title">
      <h2 id="goals-week-title" className="mb-1 text-[15px] font-bold tracking-tight">
        Metas da semana
      </h2>
      <p className="mb-4 text-[13px] text-muted">Diárias: dias concluídos sobre os agendados. Semanais: progresso sobre o alvo.</p>
      {week.goals.length ? (
        <ul className="space-y-3.5">
          {week.goals.map((line) => {
            const color = colorVar(line.goal.color)
            const done = line.ratio >= 1
            const text =
              line.kind === 'day'
                ? `${line.done}/${line.total} dias`
                : `${formatValue(line.goal, line.weekly!.rule.metric, line.done)} / ${formatValue(line.goal, line.weekly!.rule.metric, line.total)}`
            return (
              <li key={line.goal.id} className="flex items-center gap-3">
                <GoalIcon icon={line.goal.icon} color={line.goal.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <Link to={`/metas/${line.goal.id}`} className="truncate text-sm font-semibold hover:underline">
                      {line.goal.title}
                      {line.kind === 'week' ? <span className="ml-1.5 text-xs font-medium text-muted">semanal</span> : null}
                    </Link>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">
                      {text} ·{' '}
                      <span className={cn(done ? 'text-success-text' : 'text-fg')}>
                        {done ? <Check className="mb-0.5 inline size-3.5" strokeWidth={3} aria-label="no alvo" /> : null} {formatPercent(Math.min(line.ratio, 9.99))}
                      </span>
                    </span>
                  </div>
                  <Meter value={line.ratio} color={color} height={6} label={`${line.goal.title}: ${formatPercent(line.ratio)}`} />
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nenhuma meta ativa nesta semana.</p>
      )}
    </section>
  )
}

function AreasBreakdown({ week }: { week: WeekSummary }) {
  if (!week.areas.length) return null
  return (
    <section className="card p-4 sm:p-5" aria-labelledby="areas-title">
      <h2 id="areas-title" className="mb-4 text-[15px] font-bold tracking-tight">
        Equilíbrio por área
      </h2>
      <ul className="space-y-3">
        {week.areas.map((a) => (
          <li key={a.area?.id ?? 'none'}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-semibold">
                <AppIcon name={a.area?.icon} fallback="sparkles" className="size-3.5" /> {a.area?.name ?? 'Sem área'}
                <span className="ml-1.5 text-xs font-medium text-muted">
                  {a.goals} {a.goals === 1 ? 'meta' : 'metas'}
                </span>
              </span>
              <span className="text-xs font-semibold tabular-nums">{formatPercent(a.ratio)}</span>
            </div>
            <Meter value={a.ratio} color={a.area ? colorVar(a.area.color) : 'var(--fg-subtle)'} height={6} label={`${a.area?.name ?? 'Sem área'}: ${formatPercent(a.ratio)}`} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function MoodWeek({ week, engine }: { week: WeekSummary; engine: Engine }) {
  return (
    <section className="card p-4 sm:p-5" aria-labelledby="mood-title">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="mood-title" className="text-[15px] font-bold tracking-tight">
          Humor da semana
        </h2>
        {week.moodAvg !== null ? (
          <span className="text-[13px] font-semibold text-muted">
            Média <MoodIcon value={week.moodAvg} className="size-3.5" /> {formatNumber(week.moodAvg)}
          </span>
        ) : null}
      </div>
      <ol className="grid grid-cols-7 gap-1 text-center">
        {week.dates.map((date) => {
          const mood = engine.input.days[date]?.mood
          return (
            <li key={date} className="flex flex-col items-center gap-1">
              <span className={cn('grid size-9 place-items-center rounded-xl text-xl', mood ? 'bg-surface-2' : 'border border-dashed border-border-strong')} title={mood ? MOODS[mood - 1].label : 'Sem registro'}>
                {mood ? <MoodIcon value={mood} className="size-4" /> : <span aria-hidden />}
                <span className="sr-only">{mood ? MOODS[mood - 1].label : 'sem registro'}</span>
              </span>
              <span className="text-[10px] font-semibold text-subtle">{WEEKDAYS_SHORT[parseKey(date).getDay()]}</span>
            </li>
          )
        })}
      </ol>
      {week.moodDays === 0 ? <p className="mt-3 text-xs text-muted">Registre seu humor na tela Hoje para ver padrões aqui.</p> : null}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Dia                                                                  */
/* ------------------------------------------------------------------ */

function DayView({ engine }: { engine: Engine }) {
  const [params, setParams] = useSearchParams()
  const tasks = useAppStore((s) => s.tasks)
  const ref = params.get('dia')
  const date = ref && isValidKey(ref) && ref <= engine.today ? ref : engine.today
  const setDate = (d: DateKey) => setParams(d >= engine.today ? { ver: 'dia' } : { ver: 'dia', dia: d }, { replace: true })
  const day = getDay(engine, date)
  const yesterday = getDay(engine, addDays(date, -1))
  const avg7 = useMemo(() => {
    const prev = Array.from({ length: 7 }, (_, i) => getDay(engine, addDays(date, -1 - i))).filter((d) => d.required > 0 && d.date >= engine.start)
    return prev.length ? prev.reduce((a, d) => a + d.progress, 0) / prev.length : null
  }, [engine, date])
  const doneTasks = tasks.filter((t) => t.done && t.doneOn === date)
  const entry = engine.input.days[date]
  const ppDelta = day.required && avg7 !== null ? Math.round((day.progress - avg7) * 100) : null
  // Hoje ainda está em andamento: comparar com dias completos só desanimaria.
  const inProgress = date === engine.today

  const rows = [
    ...day.dailies.map((r) => ({
      key: r.goal.id,
      goal: r.goal,
      text: r.skipped ? 'Pulada' : `${formatValue(r.goal, r.rule.metric, r.value)} de ${formatValue(r.goal, r.rule.metric, r.target)}`,
      ratio: r.skipped ? 0 : r.ratio,
      status: r.skipped ? 'Pulada' : r.done ? 'Concluída' : r.value > 0 ? 'Parcial' : date === engine.today ? 'Pendente' : 'Não feita',
      done: r.done && !r.skipped,
      extra: '',
    })),
    ...day.extras.map((r) => ({
      key: r.goal.id,
      goal: r.goal,
      text: formatValue(r.goal, r.rule.metric, r.value),
      ratio: r.ratio,
      status: 'Bônus',
      done: r.done,
      extra: 'fora da agenda',
    })),
    ...day.weekly
      .filter((w) => (w.contribution?.value ?? 0) > 0)
      .map((w) => ({
        key: w.result.goal.id,
        goal: w.result.goal,
        text: `+${formatValue(w.result.goal, w.result.rule.metric, w.contribution?.value ?? 0)} · ${formatValue(w.result.goal, w.result.rule.metric, w.contribution?.cumulative ?? 0)} de ${formatValue(w.result.goal, w.result.rule.metric, w.result.target)} na semana`,
        ratio: (w.contribution?.cumulative ?? 0) / w.result.target,
        status: w.result.doneOn === date ? 'Alvo semanal batido' : 'Progresso semanal',
        done: w.result.doneOn === date,
        extra: 'semanal',
      })),
  ]

  return (
    <div className="space-y-6">
      <PeriodNav
        label={`${relativeDay(date, engine.today)}${diffDays(engine.today, date) > 1 ? '' : ` · ${formatDateShort(date)}`}`}
        onPrev={() => setDate(addDays(date, -1))}
        onNext={() => setDate(addDays(date, 1))}
        nextDisabled={date >= engine.today}
        onReset={() => setDate(engine.today)}
        resetLabel="Hoje"
        showReset={date !== engine.today}
      />

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <p className="text-[13px] font-semibold text-muted">{formatDateLong(date)}</p>
          <p className="mt-0.5 text-lg font-bold">{dayHeadline(day)}</p>
        </div>
        <Link to={date === engine.today ? '/' : `/?dia=${date}`} className={buttonClass('outline', 'sm')}>
          <Pencil className="size-4" aria-hidden /> Registrar
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Progresso"
          icon={<Target className="text-brand" />}
          value={day.required ? formatPercent(day.progress) : '—'}
          deltaText={inProgress || ppDelta === null ? undefined : `${ppDelta > 0 ? '+' : ''}${ppDelta} p.p.`}
          delta={inProgress || ppDelta === null ? undefined : ppDelta / 100}
          deltaLabel="vs média de 7 dias"
          hint={day.required ? `${day.completed} de ${day.required} metas${inProgress ? ' até agora' : ''}` : 'sem metas agendadas'}
        />
        <StatTile
          label="XP ganho"
          icon={<Zap className="text-xp" />}
          value={formatNumber(day.xp)}
          delta={inProgress ? undefined : delta(day.xp, yesterday.xp)}
          deltaLabel="vs dia anterior"
          hint={inProgress ? 'até agora — o dia ainda não acabou' : undefined}
        />
        <StatTile label="Tempo" icon={<Clock3 className="text-[var(--cat-aqua)]" />} value={formatMinutes(day.minutes)} hint="em metas de tempo" />
        <StatTile
          label="Ofensiva"
          icon={<Flame className="text-brand" />}
          value={`${day.streak} ${day.streak === 1 ? 'dia' : 'dias'}`}
          hint={day.mark === 'success' ? 'o dia contou' : day.mark === 'protected' ? 'salvo por escudo' : day.mark === 'pending' ? 'ainda pendente' : day.mark === 'rest' ? 'folga' : '—'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card p-4 sm:p-5" aria-labelledby="day-goals-title">
          <h2 id="day-goals-title" className="mb-4 text-[15px] font-bold tracking-tight">
            Metas do dia
          </h2>
          {rows.length ? (
            <ul className="space-y-3.5">
              {rows.map((r) => (
                <li key={`${r.key}-${r.extra}`} className="flex items-center gap-3">
                  <GoalIcon icon={r.goal.icon} color={r.goal.color} size="sm" done={r.done} />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-semibold">
                        {r.goal.title}
                        {r.extra ? <span className="ml-1.5 text-xs font-medium text-muted">{r.extra}</span> : null}
                      </span>
                      <span className={cn('shrink-0 text-xs font-semibold', r.done ? 'text-success-text' : 'text-muted')}>{r.status}</span>
                    </div>
                    <Meter value={r.ratio} color={colorVar(r.goal.color)} height={6} label={`${r.goal.title}: ${r.text}`} />
                    <p className="mt-1 text-xs text-muted">{r.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nenhuma meta registrada ou agendada neste dia.</p>
          )}
        </section>
        <div className="space-y-6">
          <section className="card p-4 sm:p-5" aria-labelledby="day-tasks-title">
            <h2 id="day-tasks-title" className="mb-3 flex items-center gap-2 text-[15px] font-bold tracking-tight">
              <ListTodo className="size-4 text-muted" aria-hidden /> Tarefas concluídas
              <span className="text-[13px] font-semibold text-muted">{doneTasks.length}</span>
            </h2>
            {doneTasks.length ? (
              <ul className="space-y-1.5 text-sm">
                {doneTasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-success-text" strokeWidth={3} aria-hidden />
                    <span className="truncate">{t.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nenhuma tarefa concluída.</p>
            )}
          </section>
          <section className="card p-4 sm:p-5" aria-labelledby="day-journal-title">
            <h2 id="day-journal-title" className="mb-3 text-[15px] font-bold tracking-tight">
              Diário
            </h2>
            {entry?.mood || entry?.note ? (
              <div className="space-y-2">
                {entry.mood ? (
                  <p className="text-sm">
                    <span className="mr-1.5 text-xl" aria-hidden>
                      <MoodIcon value={entry.mood} className="size-4" />
                    </span>
                    Humor: <span className="font-semibold">{MOODS[entry.mood - 1].label}</span>
                  </p>
                ) : null}
                {entry.note ? <p className="whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-sm">{entry.note}</p> : null}
              </div>
            ) : (
              <p className="text-sm text-muted">Sem anotações neste dia.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Geral                                                                */
/* ------------------------------------------------------------------ */

function OverallView({ engine }: { engine: Engine }) {
  const { totals, streak, level } = engine
  const tableWeeks = useMemo(() => heatmapWeeks(engine, 12), [engine])
  const current = startOfWeek(engine.today, engine.input.weekStartsOn)

  const xpWeeks: ColumnDatum[] = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const ws = addDays(current, (i - 11) * 7)
        const xp = weekDates(ws)
          .filter((d) => d <= engine.today && d >= engine.start)
          .reduce((acc, d) => acc + getDay(engine, d).xp, 0)
        return {
          key: ws,
          label: formatDateShort(ws),
          value: ws < startOfWeek(engine.start, engine.input.weekStartsOn) ? 0 : xp,
          valueLabel: `${formatNumber(xp)} XP`,
          details: [`Semana de ${formatWeekRange(ws)}`],
          strong: i === 11,
        }
      }),
    [engine, current],
  )
  const xpScale = niceScale(Math.max(50, ...xpWeeks.map((d) => d.value ?? 0)), 3)
  const xpAvg = xpWeeks.filter((d) => (d.value ?? 0) > 0)
  const avg = xpAvg.length ? xpAvg.reduce((a, d) => a + (d.value ?? 0), 0) / xpAvg.length : 0

  const weekRows = tableWeeks
    .slice()
    .reverse()
    .filter((w) => w[6] >= engine.start)
    .slice(0, 12)
    .map((w) => {
      const days = w.filter((d) => d <= engine.today && d >= engine.start).map((d) => getDay(engine, d))
      const req = days.filter((d) => d.required > 0)
      return [
        formatWeekRange(w[0]),
        req.length ? formatPercent(req.reduce((a, d) => a + d.progress, 0) / req.length) : '—',
        String(days.filter((d) => d.perfect).length),
        formatNumber(days.reduce((a, d) => a + d.xp, 0)),
      ]
    })

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="XP total" icon={<Zap className="text-xp" />} value={formatNumber(engine.totalXp)} hint={`Nível ${level.level} · ${level.title}`} />
        <StatTile label="Melhor ofensiva" icon={<Flame className="text-brand" />} value={`${streak.best} dias`} hint={`atual: ${streak.current}`} />
        <StatTile label="Metas concluídas" icon={<CalendarCheck className="text-success-text" />} value={formatNumber(totals.completions)} hint={`${totals.perfectDays} dias perfeitos`} />
        <StatTile label="Tempo registrado" icon={<Clock3 className="text-[var(--cat-aqua)]" />} value={formatMinutes(totals.minutes)} hint={`${totals.tasksDone} tarefas concluídas`} />
      </div>

      <ChartCard
        title="Constância"
        subtitle={`Conclusão diária · desde ${formatDateFull(engine.start)}`}
        table={<DataTable head={['Semana', 'Conclusão', 'Dias perfeitos', 'XP']} rows={weekRows} />}
      >
        <Heatmap
          today={engine.today}
          weekStartsOn={engine.input.weekStartsOn}
          since={engine.start}
          cell={(d) => overallHeatCell(engine, d)}
          ariaLabel="Mapa de calor da conclusão diária"
        />
      </ChartCard>

      <ChartCard
        title="XP por semana"
        subtitle="Últimas 12 semanas"
        table={<DataTable head={['Semana', 'XP']} rows={xpWeeks.map((d) => [d.details?.[0] ?? d.label, d.valueLabel])} />}
      >
        <ColumnChart
          data={xpWeeks}
          max={xpScale.max}
          ticks={xpScale.ticks}
          tickFormat={(n) => formatNumber(n)}
          color="var(--xp)"
          reference={avg > 0 ? { value: avg, label: `Média ${formatNumber(Math.round(avg))} XP` } : null}
          ariaLabel="XP por semana"
          height={200}
        />
      </ChartCard>

      <Facts engine={engine} />
    </div>
  )
}

function Facts({ engine }: { engine: Engine }) {
  const { totals } = engine
  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: 'calendar', label: 'Dias ativos', value: formatNumber(totals.activeDays) },
    { icon: 'calendar-days', label: 'Metas semanais batidas', value: formatNumber(totals.weeklyCompleted) },
    { icon: 'rocket', label: 'Dias em que superou uma meta', value: formatNumber(totals.overachieved) },
    { icon: 'write', label: 'Dias com anotações', value: formatNumber(totals.journalDays) },
    { icon: 'star', label: 'Maior sequência de dias perfeitos', value: formatNumber(totals.bestPerfectRun) },
    { icon: 'gift', label: 'Recompensas resgatadas', value: formatNumber(totals.purchases) },
  ]
  return (
    <section className="card p-4 sm:p-5" aria-labelledby="facts-title">
      <h2 id="facts-title" className="mb-3 text-[15px] font-bold tracking-tight">
        Em números
      </h2>
      <dl className="grid gap-x-6 sm:grid-cols-2">
        {facts.map((f) => (
          <div key={f.label} className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0">
            <dt className="flex items-center gap-2 text-muted">
              <AppIcon name={f.icon} className="size-4 text-muted" />
              {f.label}
            </dt>
            <dd className="font-bold tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
