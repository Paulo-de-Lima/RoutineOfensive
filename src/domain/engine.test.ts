import { describe, expect, it } from 'vitest'
import { addDays, startOfWeek, type DateKey } from '@/lib/date'
import { pendingUnlocks } from './achievements'
import { initialData } from './defaults'
import { computeEngine, computeSingleDay, type EngineInput } from './engine'
import { applyGoalEdit, createGoal, goalToInput, ruleAt } from './goals'
import { parseBackup, sanitizeData } from './sanitize'
import { computeGoalStats, previousWeekForComparison, summarizeWeek } from './summary'
import type { Goal, GoalInput } from './types'
import { levelFromXp, PERFECT_DAY_BONUS, xpForRatio } from './xp'

const TODAY = '2026-12-16' // quarta-feira

function input(goals: Goal[], logs: EngineInput['logs'] = {}, extra: Partial<EngineInput> = {}): EngineInput {
  return {
    goals,
    logs,
    tasks: [],
    days: {},
    purchases: [],
    unlocked: {},
    weekStartsOn: 1,
    streakRule: 'any',
    ...extra,
  }
}

const daily = (patch: Partial<GoalInput> = {}): GoalInput => ({
  title: 'Meta',
  icon: 'target',
  color: 'blue',
  areaId: null,
  metric: 'check',
  period: 'day',
  target: 1,
  days: [0, 1, 2, 3, 4, 5, 6],
  difficulty: 2,
  unit: '',
  step: 1,
  checklist: [],
  why: '',
  ...patch,
})

const done = (goal: Goal, dates: DateKey[], value = 1): EngineInput['logs'] => {
  const logs: EngineInput['logs'] = {}
  for (const d of dates) logs[d] = { [goal.id]: { value, at: 0 } }
  return logs
}

describe('xp', () => {
  it('dá XP parcial, cheio e bônus de superação de forma monotônica', () => {
    expect(xpForRatio(0, 20)).toBe(0)
    expect(xpForRatio(0.5, 20)).toBe(5)
    expect(xpForRatio(1, 20)).toBe(20)
    expect(xpForRatio(1.5, 20)).toBe(25)
    let last = 0
    for (let r = 0; r <= 2; r += 0.01) {
      const xp = xpForRatio(r, 30)
      expect(xp).toBeGreaterThanOrEqual(last)
      last = xp
    }
  })

  it('calcula nível a partir do XP total', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100)).toMatchObject({ level: 2, current: 0, needed: 150 })
    expect(levelFromXp(249)).toMatchObject({ level: 2, current: 149 })
    expect(levelFromXp(250).level).toBe(3)
  })
})

describe('ofensiva', () => {
  it('quebra num dia obrigatório perdido e fica pendente hoje', () => {
    const goal = createGoal(daily(), addDays(TODAY, -5), 0)
    const logs = done(goal, [-5, -4, -3, -1].map((n) => addDays(TODAY, n)))
    const engine = computeEngine(input([goal], logs), TODAY)
    expect(engine.days[addDays(TODAY, -2)].mark).toBe('broken')
    expect(engine.streak.current).toBe(1)
    expect(engine.streak.best).toBe(3)
    expect(engine.streak.atRisk).toBe(true)
    expect(engine.streak.extendedToday).toBe(false)
  })

  it('ganha um escudo a cada 7 dias e ele salva um dia perdido', () => {
    const goal = createGoal(daily(), addDays(TODAY, -10), 0)
    const dates = [-10, -9, -8, -7, -6, -5, -4, -2, -1, 0].map((n) => addDays(TODAY, n))
    const engine = computeEngine(input([goal], done(goal, dates)), TODAY)
    expect(engine.days[addDays(TODAY, -3)].mark).toBe('protected')
    expect(engine.streak.current).toBe(10) // 10 dias feitos; o dia protegido não soma
    expect(engine.streak.extendedToday).toBe(true)
    expect(engine.streak.shields).toBe(0)
  })

  it('não quebra em dia de folga nem em dia sem metas agendadas', () => {
    const goal = createGoal(daily({ days: [1, 2, 3, 4, 5] }), '2026-12-07', 0) // seg a sex
    const workdays = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16']
    const engine = computeEngine(
      input([goal], done(goal, workdays), { days: { '2026-12-10': { rest: true } } }),
      TODAY,
    )
    expect(engine.days['2026-12-10'].mark).toBe('rest')
    expect(engine.days['2026-12-12'].mark).toBe('neutral') // sábado
    expect(engine.streak.current).toBe(7)
  })

  it('respeita a regra "todas as metas"', () => {
    const a = createGoal(daily({ title: 'A' }), addDays(TODAY, -1), 0)
    const b = createGoal(daily({ title: 'B' }), addDays(TODAY, -1), 1)
    const logs = { [addDays(TODAY, -1)]: { [a.id]: { value: 1, at: 0 } } }
    expect(computeEngine(input([a, b], logs, { streakRule: 'any' }), TODAY).days[addDays(TODAY, -1)].mark).toBe('success')
    expect(computeEngine(input([a, b], logs, { streakRule: 'all' }), TODAY).days[addDays(TODAY, -1)].mark).toBe('broken')
  })
})

describe('metas', () => {
  it('soma bônus de dia perfeito ao XP', () => {
    const goal = createGoal(daily({ difficulty: 1 }), TODAY, 0)
    const day = computeSingleDay(input([goal], done(goal, [TODAY])), TODAY, TODAY)
    expect(day.perfect).toBe(true)
    expect(day.xp).toBe(10 + PERFECT_DAY_BONUS)
  })

  it('distribui o XP da meta semanal pelos dias em que houve progresso', () => {
    const monday = startOfWeek(TODAY, 1)
    const goal = createGoal(daily({ period: 'week', target: 2, difficulty: 2 }), monday, 0)
    const logs = done(goal, [monday, addDays(monday, 1)])
    const engine = computeEngine(input([goal], logs), TODAY)
    const week = engine.weeks[monday][0]
    expect(week.done).toBe(true)
    expect(week.doneOn).toBe(addDays(monday, 1))
    expect(week.contributions.map((c) => c.xp)).toEqual([25, 75, 0])
    expect(engine.totalXp).toBe(100)
  })

  it('avalia o passado com a regra que valia na época', () => {
    const goal = createGoal(daily({ metric: 'count', target: 8, unit: 'copos' }), addDays(TODAY, -3), 0)
    const edited = applyGoalEdit(goal, { ...goalToInput(goal), target: 4 }, addDays(TODAY, -1))
    expect(edited.rules).toHaveLength(2)
    expect(ruleAt(edited, addDays(TODAY, -2)).target).toBe(8)
    expect(ruleAt(edited, TODAY).target).toBe(4)
    const logs = done(edited, [addDays(TODAY, -2), TODAY], 4)
    const engine = computeEngine(input([edited], logs), TODAY)
    expect(engine.days[addDays(TODAY, -2)].completed).toBe(0)
    expect(engine.days[TODAY].completed).toBe(1)
  })

  it('substitui a versão quando a meta é editada no mesmo dia', () => {
    const goal = createGoal(daily({ metric: 'count', target: 8 }), TODAY, 0)
    const edited = applyGoalEdit(goal, { ...goalToInput(goal), target: 5 }, TODAY)
    expect(edited.rules).toHaveLength(1)
    expect(edited.rules[0]).toMatchObject({ from: TODAY, target: 5 })
  })

  it('calcula ofensiva e taxa por meta', () => {
    const goal = createGoal(daily(), addDays(TODAY, -4), 0)
    const logs = done(goal, [-4, -3, -1, 0].map((n) => addDays(TODAY, n)))
    const engine = computeEngine(input([goal], logs), TODAY)
    const stats = computeGoalStats(engine, goal)
    expect(stats.currentStreak).toBe(2)
    expect(stats.bestStreak).toBe(2)
    expect(stats.completions).toBe(4)
    expect(stats.rate).toBeCloseTo(4 / 5)
  })
})

describe('resumos e conquistas', () => {
  it('resume a semana e libera conquistas', () => {
    const monday = startOfWeek(TODAY, 1)
    const goal = createGoal(daily(), monday, 0)
    const logs = done(goal, [monday, addDays(monday, 1), TODAY])
    const engine = computeEngine(input([goal], logs), TODAY)
    const week = summarizeWeek(engine, monday, [])
    expect(week.days).toHaveLength(3)
    expect(week.perfectDays).toBe(3)
    expect(week.progress).toBe(1)
    const ids = pendingUnlocks(engine).map((a) => a.id)
    expect(ids).toContain('first_step')
    expect(ids).toContain('perfect_day')
    expect(ids).toContain('streak_3')
  })

  it('compara a semana em andamento com os mesmos dias da semana anterior', () => {
    const monday = startOfWeek(TODAY, 1)
    const prevMonday = addDays(monday, -7)
    const goal = createGoal(daily(), prevMonday, 0)
    // semana anterior: seg–qua feitos, qui–dom feitos também (semana cheia)
    const logs = done(goal, [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(prevMonday, i)))
    const engine = computeEngine(input([goal], logs), TODAY)
    const full = summarizeWeek(engine, prevMonday, [])
    const samePeriod = summarizeWeek(engine, prevMonday, [], 3) // seg–qua, como hoje (quarta)
    expect(full.days).toHaveLength(7)
    expect(samePeriod.days).toHaveLength(3)
    expect(samePeriod.dates).toHaveLength(7) // o gráfico continua com a semana inteira
    expect(samePeriod.xp).toBeLessThan(full.xp)
    expect(samePeriod.perfectDays).toBe(3)

    // a página usa este atalho: hoje é quarta, então a semana anterior entra só com seg–qua
    const current = previousWeekForComparison(engine, monday, [])
    expect(current.partial).toBe(true)
    expect(current.previous?.days.map((d) => d.date)).toEqual([0, 1, 2].map((i) => addDays(prevMonday, i)))
    // semana já encerrada: comparação com a semana inteira
    const past = previousWeekForComparison(engine, prevMonday, [])
    expect(past.partial).toBe(false)
  })
})

describe('sanitize', () => {
  it('aceita lixo sem quebrar e preserva dados válidos', () => {
    expect(sanitizeData(null).goals).toEqual([])
    const goal = createGoal(daily(), TODAY, 0)
    const data = sanitizeData({ goals: [goal, { id: 'x' }, 42], logs: { 'data-ruim': {}, [TODAY]: { [goal.id]: { value: 1 } } } })
    expect(data.goals).toHaveLength(1)
    expect(Object.keys(data.logs)).toEqual([TODAY])
  })

  it('lê backups exportados e rejeita arquivos estranhos', () => {
    const data = initialData()
    const file = JSON.stringify({ app: 'rotina-ofensiva', version: 1, exportedAt: '', data })
    expect(parseBackup(file).areas.length).toBeGreaterThan(0)
    expect(() => parseBackup('{oops')).toThrow()
    expect(() => parseBackup('{"foo":1}')).toThrow()
  })
})
