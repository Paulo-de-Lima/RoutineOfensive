import type { DateKey } from '@/lib/date'

export type { DateKey }
export type ID = string

/** Como a meta é medida. */
export type GoalMetric = 'check' | 'count' | 'time' | 'checklist'
/** Período em que o alvo precisa ser atingido. */
export type GoalPeriod = 'day' | 'week'
export type Difficulty = 1 | 2 | 3
export type ColorKey = 'blue' | 'orange' | 'aqua' | 'yellow' | 'magenta' | 'green' | 'violet' | 'red'

/**
 * Regras "versionadas" de uma meta. Quando o usuário muda alvo, frequência ou
 * dificuldade, uma nova versão passa a valer a partir daquele dia — o histórico
 * antigo continua sendo avaliado com a regra que estava valendo na época.
 */
export interface GoalRule {
  from: DateKey
  metric: GoalMetric
  period: GoalPeriod
  /**
   * check/dia: 1 · check/semana: nº de dias · count: unidades ·
   * time: minutos · checklist: nº de itens para concluir
   */
  target: number
  /** Dias da semana (0 = dom … 6 = sáb) em que a meta diária acontece. */
  days: number[]
  difficulty: Difficulty
}

export interface ChecklistItem {
  id: ID
  label: string
}

export interface Goal {
  id: ID
  title: string
  icon: string
  color: ColorKey
  areaId: ID | null
  /** Unidade das metas de quantidade (ex.: "copos", "páginas"). */
  unit: string
  /** Incremento do botão "+" nas metas de quantidade. */
  step: number
  checklist: ChecklistItem[]
  /** Motivação pessoal: "por que essa meta importa?" */
  why: string
  createdAt: DateKey
  archivedAt: DateKey | null
  order: number
  rules: GoalRule[]
}

export interface GoalLog {
  /** check: 0/1 · count: unidades · time: minutos · checklist: itens marcados */
  value: number
  checked?: ID[]
  skipped?: boolean
  at: number
}

export type DayLogs = Record<ID, GoalLog>

export type Priority = 0 | 1 | 2 | 3

export interface Task {
  id: ID
  title: string
  notes: string
  due: DateKey | null
  priority: Priority
  areaId: ID | null
  done: boolean
  doneOn: DateKey | null
  createdAt: number
}

export interface Area {
  id: ID
  name: string
  icon: string
  color: ColorKey
}

export type Mood = 1 | 2 | 3 | 4 | 5

export interface DayEntry {
  mood?: Mood
  note?: string
  /** Dia de folga: nada é obrigatório e a ofensiva fica protegida. */
  rest?: boolean
}

export interface Reward {
  id: ID
  title: string
  icon: string
  cost: number
}

export interface Purchase {
  id: ID
  kind: 'reward' | 'shield'
  rewardId: ID | null
  title: string
  icon: string
  cost: number
  date: DateKey
  at: number
}

/** Mínimo exigido num dia com metas para a ofensiva continuar. */
export type StreakRule = 'any' | 'half' | 'all'
export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  name: string
  theme: ThemePref
  weekStartsOn: 0 | 1
  streakRule: StreakRule
  sound: boolean
  haptics: boolean
}

export interface ActiveTimer {
  goalId: ID
  date: DateKey
  startedAt: number
}

export interface AppData {
  goals: Goal[]
  logs: Record<DateKey, DayLogs>
  tasks: Task[]
  areas: Area[]
  days: Record<DateKey, DayEntry>
  rewards: Reward[]
  purchases: Purchase[]
  /** Conquistas desbloqueadas: id → timestamp. Nunca são removidas. */
  unlocked: Record<string, number>
  settings: Settings
  timer: ActiveTimer | null
  onboarded: boolean
  lastSeenLevel: number
  /** Maior capítulo da Jornada já aberto pelo usuário. */
  storyRead: number
}

/** Valores do formulário de meta (criação/edição). */
export interface GoalInput {
  title: string
  icon: string
  color: ColorKey
  areaId: ID | null
  metric: GoalMetric
  period: GoalPeriod
  target: number
  days: number[]
  difficulty: Difficulty
  unit: string
  step: number
  checklist: ChecklistItem[]
  why: string
}
