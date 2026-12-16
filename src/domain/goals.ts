import { weekdayOf, type DateKey } from '@/lib/date'
import { formatMinutes, formatNumber, joinList, WEEKDAYS_SHORT } from '@/lib/format'
import { uid } from '@/lib/utils'
import type { ColorKey, Goal, GoalInput, GoalMetric, GoalRule } from './types'

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
export const WEEKDAYS_ONLY = [1, 2, 3, 4, 5]
export const WEEKEND_ONLY = [0, 6]

export const COLOR_KEYS: ColorKey[] = ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'green', 'violet', 'red']
export const COLOR_LABEL: Record<ColorKey, string> = {
  blue: 'Azul',
  orange: 'Laranja',
  aqua: 'Água-marinha',
  yellow: 'Amarelo',
  magenta: 'Rosa',
  green: 'Verde',
  violet: 'Violeta',
  red: 'Vermelho',
}

export const METRIC_LABEL: Record<GoalMetric, string> = {
  check: 'Sim ou não',
  count: 'Quantidade',
  time: 'Tempo',
  checklist: 'Checklist',
}

export function colorVar(color: ColorKey): string {
  return `var(--cat-${color})`
}

/** Regra válida numa data (a última versão que começou até aquele dia). */
export function ruleAt(goal: Goal, date: DateKey): GoalRule {
  let rule = goal.rules[0]
  for (const r of goal.rules) {
    if (r.from <= date) rule = r
    else break
  }
  return rule
}

export function currentRule(goal: Goal): GoalRule {
  return goal.rules[goal.rules.length - 1]
}

export function isActiveOn(goal: Goal, date: DateKey): boolean {
  return date >= goal.createdAt && (goal.archivedAt === null || date < goal.archivedAt)
}

export function isScheduledOn(goal: Goal, date: DateKey): boolean {
  if (!isActiveOn(goal, date)) return false
  const rule = ruleAt(goal, date)
  return rule.period === 'day' && rule.days.includes(weekdayOf(date))
}

export function sameDays(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort()
  const sb = [...b].sort()
  return sa.every((v, i) => v === sb[i])
}

export function describeDays(days: number[]): string {
  if (days.length === 7) return 'todos os dias'
  if (sameDays(days, WEEKDAYS_ONLY)) return 'dias úteis'
  if (sameDays(days, WEEKEND_ONLY)) return 'fins de semana'
  const order = [1, 2, 3, 4, 5, 6, 0]
  return joinList(order.filter((d) => days.includes(d)).map((d) => WEEKDAYS_SHORT[d].toLowerCase()))
}

/** Texto do alvo: "8 copos", "1h 30min", "4 vezes", "4 itens". */
export function formatTarget(goal: Pick<Goal, 'unit'>, rule: Pick<GoalRule, 'metric' | 'period' | 'target'>): string {
  switch (rule.metric) {
    case 'check':
      return rule.period === 'week' ? `${formatNumber(rule.target)} ${rule.target === 1 ? 'vez' : 'vezes'}` : 'Feito'
    case 'count':
      return `${formatNumber(rule.target)} ${goal.unit || 'vezes'}`
    case 'time':
      return formatMinutes(rule.target)
    case 'checklist':
      return `${formatNumber(rule.target)} ${rule.target === 1 ? 'item' : 'itens'}`
  }
}

/** Resumo da regra: "8 copos por dia · todos os dias", "4 vezes por semana". */
export function describeRule(goal: Pick<Goal, 'unit' | 'checklist'>, rule: GoalRule): string {
  const per = rule.period === 'week' ? 'por semana' : 'por dia'
  const days = rule.period === 'day' ? ` · ${describeDays(rule.days)}` : ''
  switch (rule.metric) {
    case 'check':
      return rule.period === 'week'
        ? `${formatNumber(rule.target)} ${rule.target === 1 ? 'vez' : 'vezes'} por semana`
        : `Diária${days}`
    case 'count':
      return `${formatNumber(rule.target)} ${goal.unit || 'vezes'} ${per}${days}`
    case 'time':
      return `${formatMinutes(rule.target)} ${per}${days}`
    case 'checklist': {
      const total = goal.checklist.length
      const req = rule.target >= total ? `${total} itens` : `${rule.target} de ${total} itens`
      return `Checklist · ${req}${days}`
    }
  }
}

/** Valor registrado formatado conforme a métrica. */
export function formatValue(goal: Pick<Goal, 'unit'>, metric: GoalMetric, value: number): string {
  switch (metric) {
    case 'check':
      return value > 0 ? `${formatNumber(value)}×` : '—'
    case 'count':
      return `${formatNumber(value)} ${goal.unit || ''}`.trim()
    case 'time':
      return formatMinutes(value)
    case 'checklist':
      return `${formatNumber(value)} ${value === 1 ? 'item' : 'itens'}`
  }
}

/** Progresso compacto: "5/8", "35min / 1h", "2/4". */
export function formatProgress(goal: Pick<Goal, 'unit'>, rule: GoalRule, value: number): string {
  if (rule.metric === 'time') return `${formatMinutes(value)} de ${formatMinutes(rule.target)}`
  if (rule.metric === 'check' && rule.period === 'day') return value > 0 ? 'Feito' : 'Pendente'
  const unit = rule.metric === 'count' ? ` ${goal.unit}` : rule.metric === 'checklist' ? ' itens' : ''
  return `${formatNumber(value)} de ${formatNumber(rule.target)}${unit}`.trimEnd()
}

export function goalToInput(goal: Goal): GoalInput {
  const rule = currentRule(goal)
  return {
    title: goal.title,
    icon: goal.icon,
    color: goal.color,
    areaId: goal.areaId,
    metric: rule.metric,
    period: rule.period,
    target: rule.target,
    days: [...rule.days],
    difficulty: rule.difficulty,
    unit: goal.unit,
    step: goal.step,
    checklist: goal.checklist.map((i) => ({ ...i })),
    why: goal.why,
  }
}

/** Cria uma meta nova a partir dos valores (já normalizados) do formulário. */
export function createGoal(input: GoalInput, createdAt: DateKey, order: number): Goal {
  const clean = normalizeInput(input)
  return {
    id: uid(),
    title: clean.title,
    icon: clean.icon || 'target',
    color: clean.color,
    areaId: clean.areaId,
    unit: clean.unit,
    step: clean.step,
    checklist: clean.checklist.map((i) => ({ id: uid(), label: i.label })),
    why: clean.why,
    createdAt,
    archivedAt: null,
    order,
    rules: [
      {
        from: createdAt,
        metric: clean.metric,
        period: clean.period,
        target: clean.target,
        days: clean.days,
        difficulty: clean.difficulty,
      },
    ],
  }
}

/**
 * Aplica uma edição. Mudanças de regra (alvo, frequência, métrica, dificuldade)
 * viram uma nova versão a partir de `today`, preservando o histórico.
 */
export function applyGoalEdit(goal: Goal, input: GoalInput, today: DateKey): Goal {
  const clean = normalizeInput(input)
  const last = currentRule(goal)
  const changed =
    last.metric !== clean.metric ||
    last.period !== clean.period ||
    last.target !== clean.target ||
    last.difficulty !== clean.difficulty ||
    !sameDays(last.days, clean.days)
  let rules = goal.rules
  if (changed) {
    const next: GoalRule = {
      from: today,
      metric: clean.metric,
      period: clean.period,
      target: clean.target,
      days: clean.days,
      difficulty: clean.difficulty,
    }
    rules = last.from >= today ? [...goal.rules.slice(0, -1), { ...next, from: last.from }] : [...goal.rules, next]
  }
  const knownIds = new Set(goal.checklist.map((i) => i.id))
  return {
    ...goal,
    title: clean.title,
    icon: clean.icon || goal.icon,
    color: clean.color,
    areaId: clean.areaId,
    unit: clean.unit,
    step: clean.step,
    why: clean.why,
    checklist: clean.checklist.map((i) => (knownIds.has(i.id) ? i : { id: uid(), label: i.label })),
    rules,
  }
}

/** Ajusta valores incoerentes vindos do formulário (ex.: check diário sempre tem alvo 1). */
export function normalizeInput(input: GoalInput): GoalInput {
  const out: GoalInput = {
    ...input,
    title: input.title.trim(),
    unit: input.unit.trim(),
    why: input.why.trim(),
    checklist: input.checklist.filter((i) => i.label.trim()).map((i) => ({ ...i, label: i.label.trim() })),
    step: Math.max(1, Math.round(input.step) || 1),
    days: [...new Set(input.days)].filter((d) => d >= 0 && d <= 6).sort(),
  }
  if (out.metric === 'checklist') out.period = 'day'
  if (out.period === 'week' || out.days.length === 0) out.days = out.period === 'week' ? [...ALL_DAYS] : out.days
  let target = Math.round(Number(out.target) || 0)
  if (out.metric === 'check' && out.period === 'day') target = 1
  if (out.metric === 'checklist') target = Math.min(Math.max(1, target), Math.max(1, out.checklist.length))
  if (out.metric === 'check' && out.period === 'week') target = Math.min(7, Math.max(1, target))
  out.target = Math.max(1, target)
  return out
}

export function validateInput(input: GoalInput): string | null {
  if (!input.title.trim()) return 'Dê um nome para a meta.'
  if (input.metric === 'checklist' && input.checklist.filter((i) => i.label.trim()).length === 0)
    return 'Adicione pelo menos um item ao checklist.'
  if (input.period === 'day' && input.days.length === 0) return 'Escolha pelo menos um dia da semana.'
  if (input.metric !== 'check' && input.metric !== 'checklist' && !(Number(input.target) > 0))
    return 'Defina um alvo maior que zero.'
  return null
}
