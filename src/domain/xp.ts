import type { Difficulty, GoalRule, Priority } from './types'

/** XP de uma meta diária concluída, por dificuldade. */
export const DIFFICULTY_XP: Record<Difficulty, number> = { 1: 10, 2: 20, 3: 30 }
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: 'Leve', 2: 'Média', 3: 'Intensa' }
/** Metas semanais valem mais, pois exigem constância ao longo da semana. */
export const WEEKLY_MULTIPLIER = 5
export const PERFECT_DAY_BONUS = 25
export const TASK_XP: Record<Priority, number> = { 0: 5, 1: 5, 2: 10, 3: 20 }
/** A partir de 150% do alvo a meta é "superada" e rende +25% de XP. */
export const OVERACHIEVE_RATIO = 1.5
export const OVERACHIEVE_BONUS = 0.25
/** Escudos protegem a ofensiva de um dia perdido. */
export const MAX_SHIELDS = 3
export const SHIELD_EVERY_DAYS = 7
export const SHIELD_COST = 250

export function goalBaseXp(rule: Pick<GoalRule, 'difficulty' | 'period'>): number {
  return DIFFICULTY_XP[rule.difficulty] * (rule.period === 'week' ? WEEKLY_MULTIPLIER : 1)
}

/**
 * XP pelo progresso de uma meta.
 * - progresso parcial rende até 50% do XP (incentiva registrar o que deu pra fazer);
 * - concluir rende 100%;
 * - superar (≥150%) rende um bônus de 25%.
 * A função é monotônica: mais progresso nunca dá menos XP.
 */
export function xpForRatio(ratio: number, base: number): number {
  if (!(ratio > 0)) return 0
  if (ratio >= 1) return Math.round(base * (ratio >= OVERACHIEVE_RATIO ? 1 + OVERACHIEVE_BONUS : 1))
  return Math.floor(base * 0.5 * ratio)
}

/** XP necessário para ir do nível `level` para o próximo. */
export function xpToNext(level: number): number {
  return 100 + 50 * (level - 1)
}

export interface LevelInfo {
  level: number
  /** XP acumulado dentro do nível atual. */
  current: number
  /** XP necessário para subir. */
  needed: number
  progress: number
  title: string
}

const LEVEL_TITLES: [number, string][] = [
  [1, 'Iniciante'],
  [3, 'Aprendiz'],
  [5, 'Persistente'],
  [8, 'Consistente'],
  [12, 'Focado em evoluir'],
  [16, 'Imparável'],
  [20, 'Elite da rotina'],
  [30, 'Lenda'],
]

export function levelTitle(level: number): string {
  let title = LEVEL_TITLES[0][1]
  for (const [min, name] of LEVEL_TITLES) if (level >= min) title = name
  return title
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1
  let remaining = Math.max(0, Math.floor(totalXp))
  while (remaining >= xpToNext(level)) {
    remaining -= xpToNext(level)
    level += 1
  }
  const needed = xpToNext(level)
  return { level, current: remaining, needed, progress: remaining / needed, title: levelTitle(level) }
}

/** XP total acumulado para alcançar um nível. */
export function totalXpForLevel(level: number): number {
  let total = 0
  for (let l = 1; l < level; l++) total += xpToNext(l)
  return total
}
