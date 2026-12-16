import { addDays, diffDays, eachDay, maxKey, startOfWeek, weekDates, type DateKey } from '@/lib/date'
import { formatMinutes, formatPercent, weekdayLong } from '@/lib/format'
import { getDay, getWeek, type DayStats, type Engine, type GoalDayResult, type WeeklyGoalResult } from './engine'
import { currentRule, isActiveOn, ruleAt } from './goals'
import type { Area, Goal } from './types'

/* ------------------------------------------------------------------ */
/* Semana                                                              */
/* ------------------------------------------------------------------ */

export interface GoalWeekLine {
  goal: Goal
  kind: 'day' | 'week'
  /** Diária: dias concluídos/agendados · semanal: valor/alvo */
  done: number
  total: number
  ratio: number
  weekly?: WeeklyGoalResult
}

export interface AreaLine {
  area: Area | null
  ratio: number
  goals: number
}

export interface WeekSummary {
  weekStart: DateKey
  dates: DateKey[]
  /** Dias da semana até hoje (os futuros ficam de fora). */
  days: DayStats[]
  progress: number | null
  xp: number
  minutes: number
  tasksDone: number
  completions: number
  perfectDays: number
  requiredDays: number
  activeDays: number
  goals: GoalWeekLine[]
  areas: AreaLine[]
  bestDay: DayStats | null
  moodAvg: number | null
  moodDays: number
}

/**
 * Resumo de uma semana. `dayLimit` considera só os primeiros N dias — usado para
 * comparar a semana em andamento com o MESMO período da semana anterior.
 */
export function summarizeWeek(engine: Engine, weekStart: DateKey, areas: Area[], dayLimit = 7): WeekSummary {
  const today = engine.today
  const dates = weekDates(weekStart)
  const counted = dates.slice(0, dayLimit)
  const days = counted.filter((d) => d <= today).map((d) => getDay(engine, d))
  const requiredDays = days.filter((d) => d.required > 0)
  const progress = requiredDays.length
    ? requiredDays.reduce((acc, d) => acc + d.progress, 0) / requiredDays.length
    : null

  // Metas diárias: dias concluídos / dias agendados (sem folgas e dias pulados).
  const dailyMap = new Map<string, GoalWeekLine>()
  for (const day of days) {
    if (day.rest) continue
    for (const r of day.dailies) {
      if (r.skipped) continue
      const line = dailyMap.get(r.goal.id) ?? { goal: r.goal, kind: 'day' as const, done: 0, total: 0, ratio: 0 }
      line.total += 1
      if (r.done) line.done += 1
      dailyMap.set(r.goal.id, line)
    }
  }
  const goals: GoalWeekLine[] = [...dailyMap.values()].map((l) => ({ ...l, ratio: l.total ? l.done / l.total : 0 }))
  for (const w of getWeek(engine, weekStart)) {
    goals.push({ goal: w.goal, kind: 'week', done: w.value, total: w.target, ratio: w.ratio, weekly: w })
  }
  goals.sort((a, b) => a.goal.order - b.goal.order)

  const areaMap = new Map<string, { area: Area | null; sum: number; goals: number }>()
  for (const line of goals) {
    const key = line.goal.areaId ?? '∅'
    const area = areas.find((a) => a.id === line.goal.areaId) ?? null
    const entry = areaMap.get(key) ?? { area, sum: 0, goals: 0 }
    entry.sum += Math.min(1, line.ratio)
    entry.goals += 1
    areaMap.set(key, entry)
  }
  const areaLines = [...areaMap.values()]
    .map((e) => ({ area: e.area, ratio: e.goals ? e.sum / e.goals : 0, goals: e.goals }))
    .sort((a, b) => b.ratio - a.ratio)

  let bestDay: DayStats | null = null
  for (const d of days) {
    if (d.required === 0 && d.xp === 0) continue
    if (!bestDay || d.progress > bestDay.progress || (d.progress === bestDay.progress && d.xp > bestDay.xp)) bestDay = d
  }

  const moods = counted.map((d) => engine.input.days[d]?.mood).filter((m): m is NonNullable<typeof m> => !!m)

  return {
    weekStart,
    dates,
    days,
    progress,
    xp: days.reduce((a, d) => a + d.xp, 0),
    minutes: days.reduce((a, d) => a + d.minutes, 0),
    tasksDone: days.reduce((a, d) => a + d.tasksDone, 0),
    completions: days.reduce((a, d) => a + d.completions, 0),
    perfectDays: days.filter((d) => d.perfect).length,
    requiredDays: requiredDays.length,
    activeDays: days.filter((d) => d.active).length,
    goals,
    areas: areaLines,
    bestDay,
    moodAvg: moods.length ? moods.reduce((a, m) => a + m, 0) / moods.length : null,
    moodDays: moods.length,
  }
}

/**
 * Semana anterior para comparação. Se `weekStart` é a semana atual (em andamento),
 * resume só os mesmos dias já decorridos (seg–qua contra seg–qua).
 */
export function previousWeekForComparison(
  engine: Engine,
  weekStart: DateKey,
  areas: Area[],
): { previous: WeekSummary | null; partial: boolean } {
  const current = startOfWeek(engine.today, engine.input.weekStartsOn)
  const elapsed = weekStart === current ? diffDays(engine.today, weekStart) + 1 : 7
  const partial = elapsed < 7
  const prevStart = addDays(weekStart, -7)
  if (prevStart < startOfWeek(engine.start, engine.input.weekStartsOn)) return { previous: null, partial }
  return { previous: summarizeWeek(engine, prevStart, areas, elapsed), partial }
}

/** Variação relativa entre dois valores (null quando não há base de comparação). */
export function delta(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null) return null
  if (previous === 0) return current === 0 ? 0 : null
  return (current - previous) / Math.abs(previous)
}

export interface Insight {
  tone: 'good' | 'neutral' | 'attention'
  title: string
  text: string
}

/** `partial`: a semana está em andamento e `previous` cobre os mesmos dias da semana anterior. */
export function weekInsights(week: WeekSummary, previous: WeekSummary | null, partial = false): Insight[] {
  const reference = partial ? 'aos mesmos dias da semana anterior' : 'à semana anterior'
  const out: Insight[] = []
  if (week.bestDay && week.bestDay.required > 0) {
    out.push({
      tone: 'good',
      title: 'Melhor dia',
      text: `${weekdayLong(week.bestDay.date)}, com ${formatPercent(week.bestDay.progress)} das metas${week.bestDay.perfect ? ' — dia perfeito' : ''}.`,
    })
  }
  const ranked = week.goals.filter((g) => g.total > 0)
  const best = [...ranked].sort((a, b) => b.ratio - a.ratio || b.total - a.total)[0]
  if (best && best.ratio > 0) {
    out.push({
      tone: 'good',
      title: 'Mais consistente',
      text:
        best.kind === 'day'
          ? `${best.goal.title}: ${best.done} de ${best.total} dias concluídos.`
          : `${best.goal.title}: ${formatPercent(Math.min(best.ratio, 9.99))} do alvo semanal.`,
    })
  }
  const worst = [...ranked].filter((g) => g.ratio < 0.5 && (g.kind === 'week' || g.total >= 2)).sort((a, b) => a.ratio - b.ratio)[0]
  if (worst && worst.goal.id !== best?.goal.id) {
    out.push({
      tone: 'attention',
      title: 'Precisa de atenção',
      text:
        worst.kind === 'day'
          ? `${worst.goal.title}: ${worst.done} de ${worst.total} dias. Que tal um alvo menor para ganhar ritmo?`
          : `${worst.goal.title}: ${formatPercent(worst.ratio)} do alvo semanal até agora.`,
    })
  }
  if (previous && previous.progress !== null && week.progress !== null) {
    const diff = Math.round((week.progress - previous.progress) * 100)
    if (diff !== 0) {
      out.push({
        tone: diff > 0 ? 'good' : 'attention',
        title: diff > 0 ? 'Evolução' : 'Comparação',
        text: `${diff > 0 ? '+' : ''}${diff} pontos percentuais de conclusão em relação ${reference}.`,
      })
    }
  }
  if (week.minutes > 0 && previous) {
    const diff = week.minutes - previous.minutes
    if (Math.abs(diff) >= 15) {
      out.push({
        tone: diff > 0 ? 'good' : 'neutral',
        title: 'Tempo investido',
        text: `${formatMinutes(week.minutes)} registrados — ${formatMinutes(Math.abs(diff))} ${diff > 0 ? 'a mais' : 'a menos'} ${partial ? 'que nos mesmos dias da semana anterior' : 'que na semana anterior'}.`,
      })
    }
  }
  return out.slice(0, 4)
}

export function dayHeadline(day: DayStats): string {
  if (day.rest) return 'Dia de folga. Descansar também faz parte da evolução.'
  if (day.required === 0) {
    return day.active ? 'Sem metas obrigatórias, mas você se movimentou. Bônus!' : 'Nenhuma meta agendada para este dia.'
  }
  if (day.perfect) return `Dia perfeito! Todas as ${day.required} metas concluídas.`
  if (day.progress >= 0.5) return `Bom ritmo: ${day.completed} de ${day.required} metas concluídas.`
  if (day.progress > 0) return `Começou bem: ${day.completed} de ${day.required} metas concluídas.`
  return `Nenhuma das ${day.required} metas foi registrada ainda.`
}

/* ------------------------------------------------------------------ */
/* Mapa de calor                                                       */
/* ------------------------------------------------------------------ */

/** 0 = sem progresso · 1–3 = parcial · 4 = dia perfeito/concluído */
export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface HeatCell {
  date: DateKey
  level: HeatLevel | null
  kind: 'future' | 'before' | 'rest' | 'empty' | 'value'
  label: string
}

export function levelFromRatio(ratio: number): HeatLevel {
  if (ratio <= 0) return 0
  if (ratio < 0.4) return 1
  if (ratio < 0.7) return 2
  if (ratio < 1) return 3
  return 4
}

/** Semanas (colunas) de 7 dias para o mapa de calor geral. */
export function heatmapWeeks(engine: Engine, weeksBack: number): DateKey[][] {
  const lastStart = startOfWeek(engine.today, engine.input.weekStartsOn)
  const firstStart = addDays(lastStart, -7 * (weeksBack - 1))
  const weeks: DateKey[][] = []
  for (let ws = firstStart; ws <= lastStart; ws = addDays(ws, 7)) weeks.push(weekDates(ws))
  return weeks
}

export function overallHeatCell(engine: Engine, date: DateKey): HeatCell {
  if (date > engine.today) return { date, level: null, kind: 'future', label: '' }
  if (date < engine.start) return { date, level: null, kind: 'before', label: 'Sem registros' }
  const day = getDay(engine, date)
  if (day.rest) return { date, level: null, kind: 'rest', label: 'Dia de folga' }
  if (day.required === 0) {
    return day.active
      ? { date, level: 2, kind: 'value', label: 'Atividade extra (sem metas no dia)' }
      : { date, level: null, kind: 'empty', label: 'Sem metas agendadas' }
  }
  return {
    date,
    level: levelFromRatio(day.progress),
    kind: 'value',
    label: `${formatPercent(day.progress)} · ${day.completed}/${day.required} metas${day.perfect ? ' · dia perfeito' : ''}`,
  }
}

/* ------------------------------------------------------------------ */
/* Estatísticas por meta                                               */
/* ------------------------------------------------------------------ */

export type GoalDayStatus = 'done' | 'partial' | 'missed' | 'skipped' | 'pending' | 'rest' | 'off' | 'bonus'

export interface GoalHistoryEntry {
  date: DateKey
  value: number
  target: number
  ratio: number
  status: GoalDayStatus
}

export interface GoalStats {
  unit: 'dias' | 'semanas'
  currentStreak: number
  bestStreak: number
  /** Taxa de conclusão recente (30 dias para diárias, 8 semanas para semanais). */
  rate: number | null
  rateLabel: string
  total: number
  completions: number
  history: GoalHistoryEntry[]
  weeks: WeeklyGoalResult[]
}

export function goalDayResult(engine: Engine, goal: Goal, date: DateKey): GoalDayResult | null {
  const day = getDay(engine, date)
  return day.dailies.find((r) => r.goal.id === goal.id) ?? day.extras.find((r) => r.goal.id === goal.id) ?? null
}

export function goalDayStatus(engine: Engine, goal: Goal, date: DateKey): GoalHistoryEntry {
  const today = engine.today
  if (!isActiveOn(goal, date) || date > today) return { date, value: 0, target: 0, ratio: 0, status: 'off' }
  const rule = ruleAt(goal, date)
  const day = getDay(engine, date)
  if (rule.period === 'week') {
    const entry = day.weekly.find((w) => w.result.goal.id === goal.id)
    const value = entry?.contribution?.value ?? 0
    const target = entry?.result.target ?? rule.target
    return { date, value, target, ratio: value / Math.max(1, target), status: value > 0 ? 'done' : 'off' }
  }
  const r = goalDayResult(engine, goal, date)
  if (!r) return { date, value: 0, target: rule.target, ratio: 0, status: 'off' }
  let status: GoalDayStatus
  if (r.skipped) status = 'skipped'
  else if (!r.scheduled) status = 'bonus'
  else if (day.rest) status = r.done ? 'done' : 'rest'
  else if (r.done) status = 'done'
  else if (date === today) status = r.value > 0 ? 'partial' : 'pending'
  else status = r.value > 0 ? 'partial' : 'missed'
  return { date, value: r.value, target: r.target, ratio: r.ratio, status }
}

export function computeGoalStats(engine: Engine, goal: Goal): GoalStats {
  const today = engine.today
  const end = goal.archivedAt ? addDays(goal.archivedAt, -1) : today
  const rule = currentRule(goal)
  const isWeekly = rule.period === 'week'
  const dates = eachDay(goal.createdAt, end < today ? end : today)

  let total = 0
  let completions = 0
  const history: GoalHistoryEntry[] = []
  let streak = 0
  let best = 0

  for (const date of dates) {
    const entry = goalDayStatus(engine, goal, date)
    total += entry.value
    if (ruleAt(goal, date).period === 'day') {
      if (entry.status === 'done' || (entry.status === 'bonus' && entry.ratio >= 1)) completions += 1
      if (entry.status === 'done') streak += 1
      else if (entry.status === 'missed' || entry.status === 'partial') {
        if (date !== today) streak = 0
      }
      best = Math.max(best, streak)
    }
    if (entry.status !== 'off' || entry.value > 0) history.push(entry)
  }

  // Semanas (para metas semanais).
  const weeks: WeeklyGoalResult[] = []
  if (isWeekly) {
    let wStreak = 0
    let wBest = 0
    const currentWeek = startOfWeek(today, engine.input.weekStartsOn)
    for (
      let ws = startOfWeek(goal.createdAt, engine.input.weekStartsOn);
      ws <= currentWeek && ws <= end;
      ws = addDays(ws, 7)
    ) {
      const w = getWeek(engine, ws).find((r) => r.goal.id === goal.id)
      if (!w) continue
      weeks.push(w)
      if (w.done) {
        wStreak += 1
        completions += 1
      } else if (ws !== currentWeek) wStreak = 0
      wBest = Math.max(wBest, wStreak)
    }
    streak = wStreak
    best = wBest
  }

  let rate: number | null = null
  let rateLabel = ''
  if (isWeekly) {
    const recent = weeks.filter((w) => w.weekStart !== startOfWeek(today, engine.input.weekStartsOn) || w.done).slice(-8)
    rate = recent.length ? recent.filter((w) => w.done).length / recent.length : null
    rateLabel = 'últimas 8 semanas'
  } else {
    const from = maxKey(goal.createdAt, addDays(today, -29))
    const window = history.filter((h) => h.date >= from && h.date < today && ['done', 'partial', 'missed'].includes(h.status))
    const todayEntry = history.find((h) => h.date === today && h.status === 'done')
    const considered = todayEntry ? [...window, todayEntry] : window
    rate = considered.length ? considered.filter((h) => h.status === 'done').length / considered.length : null
    rateLabel = diffDays(today, goal.createdAt) >= 29 ? 'últimos 30 dias' : 'desde o início'
  }

  return {
    unit: isWeekly ? 'semanas' : 'dias',
    currentStreak: streak,
    bestStreak: best,
    rate,
    rateLabel,
    total,
    completions,
    history,
    weeks,
  }
}

/** Ofensiva atual de uma meta, andando para trás a partir de hoje (rápido para listas). */
export function quickGoalStreak(engine: Engine, goal: Goal): { count: number; unit: 'dias' | 'semanas' } {
  const today = engine.today
  const rule = currentRule(goal)
  if (rule.period === 'week') {
    const ws0 = startOfWeek(today, engine.input.weekStartsOn)
    let count = 0
    for (let i = 0, ws = ws0; i < 260; i++, ws = addDays(ws, -7)) {
      const w = getWeek(engine, ws).find((r) => r.goal.id === goal.id)
      if (!w) break
      if (w.done) count += 1
      else if (ws !== ws0) break
    }
    return { count, unit: 'semanas' }
  }
  let count = 0
  for (let i = 0, date = today; i < 800 && date >= goal.createdAt; i++, date = addDays(date, -1)) {
    const entry = goalDayStatus(engine, goal, date)
    if (entry.status === 'done') count += 1
    else if (entry.status === 'missed' || (entry.status === 'partial' && date !== today)) break
  }
  return { count, unit: 'dias' }
}

/** Status dos últimos `n` dias (para os pontinhos da lista de metas). */
export function recentStatuses(engine: Engine, goal: Goal, n: number): GoalHistoryEntry[] {
  return Array.from({ length: n }, (_, i) => goalDayStatus(engine, goal, addDays(engine.today, i - n + 1)))
}
