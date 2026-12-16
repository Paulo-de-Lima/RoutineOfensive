import type { Engine } from './engine'

export type AchievementTier = 'bronze' | 'silver' | 'gold'
export type AchievementIcon =
  | 'target'
  | 'star'
  | 'flame'
  | 'crown'
  | 'medal'
  | 'check'
  | 'repeat'
  | 'calendar'
  | 'clock'
  | 'list'
  | 'rocket'
  | 'book'
  | 'trending'
  | 'gift'
  | 'zap'

export interface AchievementDef {
  id: string
  title: string
  description: string
  icon: AchievementIcon
  tier: AchievementTier
  coins: number
  progress: (engine: Engine) => number
  target: number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_step', title: 'Primeiro passo', description: 'Conclua sua primeira meta.', icon: 'target', tier: 'bronze', coins: 10, target: 1, progress: (e) => e.totals.completions },
  { id: 'perfect_day', title: 'Dia perfeito', description: 'Conclua todas as metas de um dia.', icon: 'star', tier: 'bronze', coins: 25, target: 1, progress: (e) => e.totals.perfectDays },
  { id: 'streak_3', title: 'Aquecendo', description: 'Chegue a 3 dias de ofensiva.', icon: 'flame', tier: 'bronze', coins: 15, target: 3, progress: (e) => e.streak.best },
  { id: 'streak_7', title: 'Semana em chamas', description: 'Chegue a 7 dias de ofensiva.', icon: 'flame', tier: 'silver', coins: 50, target: 7, progress: (e) => e.streak.best },
  { id: 'streak_14', title: 'Duas semanas firmes', description: 'Chegue a 14 dias de ofensiva.', icon: 'flame', tier: 'silver', coins: 80, target: 14, progress: (e) => e.streak.best },
  { id: 'streak_30', title: 'Mês imparável', description: 'Chegue a 30 dias de ofensiva.', icon: 'flame', tier: 'gold', coins: 150, target: 30, progress: (e) => e.streak.best },
  { id: 'streak_100', title: 'Lenda da ofensiva', description: 'Chegue a 100 dias de ofensiva.', icon: 'crown', tier: 'gold', coins: 500, target: 100, progress: (e) => e.streak.best },
  { id: 'perfect_10', title: 'Colecionador de estrelas', description: 'Tenha 10 dias perfeitos.', icon: 'star', tier: 'silver', coins: 100, target: 10, progress: (e) => e.totals.perfectDays },
  { id: 'perfect_run_7', title: 'Semana impecável', description: 'Faça 7 dias perfeitos seguidos.', icon: 'medal', tier: 'gold', coins: 200, target: 7, progress: (e) => e.totals.bestPerfectRun },
  { id: 'completions_50', title: 'Constância', description: 'Conclua 50 metas.', icon: 'check', tier: 'silver', coins: 50, target: 50, progress: (e) => e.totals.completions },
  { id: 'completions_250', title: 'Hábito formado', description: 'Conclua 250 metas.', icon: 'repeat', tier: 'gold', coins: 200, target: 250, progress: (e) => e.totals.completions },
  { id: 'weekly_1', title: 'Meta da semana', description: 'Complete uma meta semanal.', icon: 'calendar', tier: 'bronze', coins: 25, target: 1, progress: (e) => e.totals.weeklyCompleted },
  { id: 'weekly_10', title: 'Ritmo semanal', description: 'Complete 10 metas semanais.', icon: 'calendar', tier: 'silver', coins: 100, target: 10, progress: (e) => e.totals.weeklyCompleted },
  { id: 'hours_10', title: '10 horas de foco', description: 'Registre 10 horas em metas de tempo.', icon: 'clock', tier: 'silver', coins: 50, target: 600, progress: (e) => e.totals.minutes },
  { id: 'hours_100', title: 'Centena de horas', description: 'Registre 100 horas em metas de tempo.', icon: 'clock', tier: 'gold', coins: 300, target: 6000, progress: (e) => e.totals.minutes },
  { id: 'tasks_10', title: 'Mãos à obra', description: 'Conclua 10 tarefas.', icon: 'list', tier: 'bronze', coins: 25, target: 10, progress: (e) => e.totals.tasksDone },
  { id: 'tasks_100', title: 'Máquina de produtividade', description: 'Conclua 100 tarefas.', icon: 'list', tier: 'gold', coins: 200, target: 100, progress: (e) => e.totals.tasksDone },
  { id: 'overachiever', title: 'Além da meta', description: 'Supere 150% do alvo de uma meta num dia.', icon: 'rocket', tier: 'bronze', coins: 20, target: 1, progress: (e) => e.totals.overachieved },
  { id: 'journal_7', title: 'Diário de bordo', description: 'Escreva anotações em 7 dias diferentes.', icon: 'book', tier: 'silver', coins: 30, target: 7, progress: (e) => e.totals.journalDays },
  { id: 'comeback', title: 'Volta por cima', description: 'Perca a ofensiva e reconstrua 3 dias seguidos.', icon: 'trending', tier: 'silver', coins: 40, target: 1, progress: (e) => (e.totals.comeback ? 1 : 0) },
  { id: 'first_reward', title: 'Merecido!', description: 'Resgate sua primeira recompensa na loja.', icon: 'gift', tier: 'bronze', coins: 10, target: 1, progress: (e) => e.totals.purchases },
  { id: 'level_5', title: 'Nível 5', description: 'Alcance o nível 5.', icon: 'zap', tier: 'bronze', coins: 50, target: 5, progress: (e) => e.level.level },
  { id: 'level_10', title: 'Nível 10', description: 'Alcance o nível 10.', icon: 'zap', tier: 'silver', coins: 100, target: 10, progress: (e) => e.level.level },
  { id: 'level_20', title: 'Nível 20', description: 'Alcance o nível 20.', icon: 'crown', tier: 'gold', coins: 250, target: 20, progress: (e) => e.level.level },
]

export const ACHIEVEMENT_COINS: Record<string, number> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a.coins]))

export interface AchievementStatus {
  def: AchievementDef
  current: number
  unlockedAt: number | null
}

export function achievementStatuses(engine: Engine): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => ({
    def,
    current: Math.min(def.target, def.progress(engine)),
    unlockedAt: engine.input.unlocked[def.id] ?? null,
  }))
}

/** Conquistas cujo critério foi atingido mas que ainda não foram registradas. */
export function pendingUnlocks(engine: Engine): AchievementDef[] {
  return ACHIEVEMENTS.filter((def) => !engine.input.unlocked[def.id] && def.progress(engine) >= def.target)
}
