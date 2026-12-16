/**
 * Motor de estatísticas. Tudo (XP, nível, moedas, ofensiva, resumos) é DERIVADO
 * dos registros — nada de pontuação "solta" guardada. Assim, desmarcar algo
 * remove o XP correspondente e os números nunca ficam inconsistentes.
 */
import { addDays, eachDay, minKey, startOfWeek, weekDates, weekdayOf, type DateKey } from '@/lib/date'
import { isActiveOn, ruleAt } from './goals'
import type {
  AppData,
  Goal,
  GoalRule,
  StreakRule,
} from './types'
import {
  goalBaseXp,
  levelFromXp,
  MAX_SHIELDS,
  OVERACHIEVE_RATIO,
  PERFECT_DAY_BONUS,
  SHIELD_EVERY_DAYS,
  TASK_XP,
  xpForRatio,
  type LevelInfo,
} from './xp'
import { ACHIEVEMENT_COINS } from './achievements'

export type EngineInput = Pick<AppData, 'goals' | 'logs' | 'tasks' | 'days' | 'purchases' | 'unlocked'> & {
  weekStartsOn: 0 | 1
  streakRule: StreakRule
}

export interface GoalDayResult {
  goal: Goal
  rule: GoalRule
  date: DateKey
  value: number
  target: number
  ratio: number
  done: boolean
  skipped: boolean
  scheduled: boolean
  xp: number
}

export interface WeeklyContribution {
  date: DateKey
  value: number
  cumulative: number
  xp: number
}

export interface WeeklyGoalResult {
  goal: Goal
  rule: GoalRule
  weekStart: DateKey
  value: number
  target: number
  ratio: number
  done: boolean
  doneOn: DateKey | null
  xp: number
  contributions: WeeklyContribution[]
}

export interface WeeklyOnDay {
  result: WeeklyGoalResult
  contribution: WeeklyContribution | null
}

/**
 * success: o dia conta para a ofensiva · protected: um escudo salvou o dia ·
 * broken: a ofensiva zerou · neutral: dia sem metas e sem atividade ·
 * pending: hoje, ainda dá tempo · rest: dia de folga
 */
export type StreakMark = 'success' | 'protected' | 'broken' | 'neutral' | 'pending' | 'rest'

export interface DayStats {
  date: DateKey
  rest: boolean
  /** Metas diárias agendadas para o dia (inclusive as puladas). */
  dailies: GoalDayResult[]
  /** Metas diárias fora da agenda do dia, mas registradas mesmo assim (bônus). */
  extras: GoalDayResult[]
  weekly: WeeklyOnDay[]
  required: number
  completed: number
  /** Progresso médio das metas obrigatórias do dia (0–1). */
  progress: number
  perfect: boolean
  active: boolean
  goalXp: number
  taskXp: number
  bonusXp: number
  xp: number
  minutes: number
  tasksDone: number
  /** Metas concluídas no dia (diárias + semanais que bateram o alvo neste dia). */
  completions: number
  overachieved: boolean
  streak: number
  mark: StreakMark
  shields: number
}

export interface Totals {
  completions: number
  minutes: number
  tasksDone: number
  perfectDays: number
  activeDays: number
  journalDays: number
  weeklyCompleted: number
  overachieved: number
  bestPerfectRun: number
  comeback: boolean
  purchases: number
}

export interface StreakInfo {
  current: number
  best: number
  shields: number
  /** O dia de hoje já conta para a ofensiva? */
  extendedToday: boolean
  /** Hoje tem metas e ainda não foi cumprido. */
  atRisk: boolean
}

export interface Engine {
  today: DateKey
  start: DateKey
  input: EngineInput
  days: Record<DateKey, DayStats>
  weeks: Record<DateKey, WeeklyGoalResult[]>
  totalXp: number
  level: LevelInfo
  coins: number
  coinsEarned: number
  coinsSpent: number
  streak: StreakInfo
  totals: Totals
}

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

function logValue(input: EngineInput, date: DateKey, goalId: string): { value: number; skipped: boolean } {
  const log = input.logs[date]?.[goalId]
  if (!log) return { value: 0, skipped: false }
  if (log.skipped) return { value: 0, skipped: true }
  return { value: Math.max(0, log.value), skipped: false }
}

/** Resultado de uma meta SEMANAL numa semana (contribuições até `today`). */
export function computeWeeklyGoal(
  input: EngineInput,
  goal: Goal,
  weekStart: DateKey,
  today: DateKey,
): WeeklyGoalResult | null {
  let rule: GoalRule | null = null
  const contributions: WeeklyContribution[] = []
  for (const date of weekDates(weekStart)) {
    if (date > today) break
    if (!isActiveOn(goal, date)) continue
    const r = ruleAt(goal, date)
    if (r.period !== 'week') continue
    rule = r
    const { value } = logValue(input, date, goal.id)
    contributions.push({ date, value, cumulative: 0, xp: 0 })
  }
  if (!rule) return null
  const target = Math.max(1, rule.target)
  const base = goalBaseXp(rule)
  let cumulative = 0
  let doneOn: DateKey | null = null
  for (const c of contributions) {
    const before = cumulative
    cumulative += c.value
    c.cumulative = cumulative
    c.xp = xpForRatio(cumulative / target, base) - xpForRatio(before / target, base)
    if (!doneOn && cumulative >= target) doneOn = c.date
  }
  const ratio = cumulative / target
  return {
    goal,
    rule,
    weekStart,
    value: cumulative,
    target,
    ratio,
    done: ratio >= 1,
    doneOn,
    xp: xpForRatio(ratio, base),
    contributions,
  }
}

export function computeWeek(input: EngineInput, weekStart: DateKey, today: DateKey): WeeklyGoalResult[] {
  const out: WeeklyGoalResult[] = []
  for (const goal of input.goals) {
    const result = computeWeeklyGoal(input, goal, weekStart, today)
    if (result) out.push(result)
  }
  return out
}

function tasksByDate(input: EngineInput): Map<DateKey, { count: number; xp: number }> {
  const map = new Map<DateKey, { count: number; xp: number }>()
  for (const task of input.tasks) {
    if (!task.done || !task.doneOn) continue
    const entry = map.get(task.doneOn) ?? { count: 0, xp: 0 }
    entry.count += 1
    entry.xp += TASK_XP[task.priority] ?? TASK_XP[0]
    map.set(task.doneOn, entry)
  }
  return map
}

/** Estatísticas de um dia (sem a parte de ofensiva, que depende da linha do tempo). */
export function computeDay(
  input: EngineInput,
  date: DateKey,
  weekResults: WeeklyGoalResult[],
  tasks: { count: number; xp: number } | undefined,
): DayStats {
  const weekday = weekdayOf(date)
  const rest = !!input.days[date]?.rest
  const dailies: GoalDayResult[] = []
  const extras: GoalDayResult[] = []

  for (const goal of input.goals) {
    if (!isActiveOn(goal, date)) continue
    const rule = ruleAt(goal, date)
    if (rule.period !== 'day') continue
    const { value, skipped } = logValue(input, date, goal.id)
    const scheduled = rule.days.includes(weekday)
    if (!scheduled && value <= 0) continue
    const target = Math.max(1, rule.target)
    const ratio = value / target
    const result: GoalDayResult = {
      goal,
      rule,
      date,
      value,
      target,
      ratio,
      done: ratio >= 1,
      skipped,
      scheduled,
      xp: skipped ? 0 : xpForRatio(ratio, goalBaseXp(rule)),
    }
    if (scheduled) dailies.push(result)
    else extras.push(result)
  }

  const weekly: WeeklyOnDay[] = []
  for (const result of weekResults) {
    if (!isActiveOn(result.goal, date) || ruleAt(result.goal, date).period !== 'week') continue
    weekly.push({ result, contribution: result.contributions.find((c) => c.date === date) ?? null })
  }

  const requiredList = rest ? [] : dailies.filter((d) => !d.skipped)
  const required = requiredList.length
  const completed = requiredList.filter((d) => d.done).length
  const progress = required
    ? requiredList.reduce((acc, d) => acc + Math.min(1, d.ratio), 0) / required
    : 0
  const perfect = required > 0 && completed === required

  let goalXp = 0
  let minutes = 0
  let completions = 0
  let overachieved = false
  let active = false
  for (const d of [...dailies, ...extras]) {
    goalXp += d.xp
    if (d.value > 0) active = true
    if (d.rule.metric === 'time') minutes += d.value
    if (d.done && !d.skipped) completions += 1
    if (d.ratio >= OVERACHIEVE_RATIO) overachieved = true
  }
  for (const w of weekly) {
    if (!w.contribution) continue
    goalXp += w.contribution.xp
    if (w.contribution.value > 0) active = true
    if (w.result.rule.metric === 'time') minutes += w.contribution.value
    if (w.result.doneOn === date) completions += 1
  }
  const tasksDone = tasks?.count ?? 0
  const taskXp = tasks?.xp ?? 0
  if (tasksDone > 0) active = true
  const bonusXp = perfect ? PERFECT_DAY_BONUS : 0

  return {
    date,
    rest,
    dailies,
    extras,
    weekly,
    required,
    completed,
    progress,
    perfect,
    active,
    goalXp,
    taskXp,
    bonusXp,
    xp: goalXp + taskXp + bonusXp,
    minutes,
    tasksDone,
    completions,
    overachieved,
    streak: 0,
    mark: 'neutral',
    shields: 0,
  }
}

/** Calcula um único dia do zero (para feedback imediato antes/depois de uma ação). */
export function computeSingleDay(input: EngineInput, date: DateKey, today: DateKey): DayStats {
  const weekStart = startOfWeek(date, input.weekStartsOn)
  const week = computeWeek(input, weekStart, today)
  return computeDay(input, date, week, tasksByDate(input).get(date))
}

export function dayCountsForStreak(day: DayStats, rule: StreakRule): boolean {
  if (day.required === 0) return day.active
  if (rule === 'any') return day.active
  if (rule === 'half') return day.progress >= 0.5
  return day.perfect
}

function earliestDate(input: EngineInput, today: DateKey): DateKey {
  let start = today
  for (const goal of input.goals) start = minKey(start, goal.createdAt)
  for (const date of Object.keys(input.logs)) start = minKey(start, date)
  for (const task of input.tasks) if (task.doneOn) start = minKey(start, task.doneOn)
  return start
}

/* ------------------------------------------------------------------ */
/* Motor completo                                                      */
/* ------------------------------------------------------------------ */

export function computeEngine(input: EngineInput, today: DateKey): Engine {
  const start = earliestDate(input, today)
  const taskMap = tasksByDate(input)

  const weeks: Record<DateKey, WeeklyGoalResult[]> = {}
  for (let ws = startOfWeek(start, input.weekStartsOn); ws <= today; ws = addDays(ws, 7)) {
    weeks[ws] = computeWeek(input, ws, today)
  }

  const shieldPurchases = new Map<DateKey, number>()
  let coinsSpent = 0
  for (const p of input.purchases) {
    coinsSpent += p.cost
    if (p.kind === 'shield') shieldPurchases.set(p.date, (shieldPurchases.get(p.date) ?? 0) + 1)
  }

  const days: Record<DateKey, DayStats> = {}
  let totalXp = 0
  let streak = 0
  let best = 0
  let shields = 0
  let hadBreak = false
  let comeback = false
  let perfectRun = 0
  let bestPerfectRun = 0
  const totals: Totals = {
    completions: 0,
    minutes: 0,
    tasksDone: 0,
    perfectDays: 0,
    activeDays: 0,
    journalDays: 0,
    weeklyCompleted: 0,
    overachieved: 0,
    bestPerfectRun: 0,
    comeback: false,
    purchases: input.purchases.length,
  }

  for (const date of eachDay(start, today)) {
    const day = computeDay(input, date, weeks[startOfWeek(date, input.weekStartsOn)] ?? [], taskMap.get(date))
    shields = Math.min(MAX_SHIELDS, shields + (shieldPurchases.get(date) ?? 0))

    let mark: StreakMark
    const counts = dayCountsForStreak(day, input.streakRule)
    if (day.rest) mark = day.active ? 'success' : 'rest'
    else if (counts) mark = 'success'
    else if (day.required === 0) mark = 'neutral'
    else if (date === today) mark = 'pending'
    else if (shields > 0) {
      shields -= 1
      mark = 'protected'
    } else mark = 'broken'

    if (mark === 'success') {
      streak += 1
      if (streak % SHIELD_EVERY_DAYS === 0) shields = Math.min(MAX_SHIELDS, shields + 1)
      if (hadBreak && streak >= 3) comeback = true
    } else if (mark === 'broken') {
      if (streak > 0) hadBreak = true
      streak = 0
    }
    best = Math.max(best, streak)

    if (day.perfect) {
      perfectRun += 1
      bestPerfectRun = Math.max(bestPerfectRun, perfectRun)
    } else if (day.required > 0 && date !== today) {
      perfectRun = 0
    }

    day.mark = mark
    day.streak = streak
    day.shields = shields
    days[date] = day

    totalXp += day.xp
    totals.completions += day.completions
    totals.minutes += day.minutes
    totals.tasksDone += day.tasksDone
    if (day.perfect) totals.perfectDays += 1
    if (day.active) totals.activeDays += 1
    if (day.overachieved) totals.overachieved += 1
    if (input.days[date]?.note?.trim()) totals.journalDays += 1
  }

  for (const list of Object.values(weeks)) for (const w of list) if (w.done) totals.weeklyCompleted += 1
  totals.bestPerfectRun = bestPerfectRun
  totals.comeback = comeback

  const todayStats = days[today]
  const achievementCoins = Object.keys(input.unlocked).reduce((acc, id) => acc + (ACHIEVEMENT_COINS[id] ?? 0), 0)
  const coinsEarned = totalXp + achievementCoins

  return {
    today,
    start,
    input,
    days,
    weeks,
    totalXp,
    level: levelFromXp(totalXp),
    coins: coinsEarned - coinsSpent,
    coinsEarned,
    coinsSpent,
    streak: {
      current: streak,
      best,
      shields,
      extendedToday: todayStats?.mark === 'success',
      atRisk: todayStats?.mark === 'pending',
    },
    totals,
  }
}

/** Dia do motor; para datas fora do intervalo calculado, calcula na hora. */
export function getDay(engine: Engine, date: DateKey): DayStats {
  const cached = engine.days[date]
  if (cached) return cached
  return computeSingleDay(engine.input, date, engine.today)
}

export function getWeek(engine: Engine, weekStart: DateKey): WeeklyGoalResult[] {
  return engine.weeks[weekStart] ?? computeWeek(engine.input, weekStart, engine.today)
}
