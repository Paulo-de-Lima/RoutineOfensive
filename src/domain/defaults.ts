import { ALL_DAYS, WEEKDAYS_ONLY } from './goals'
import type { AppData, Area, ChecklistItem, GoalInput, Reward, Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'system',
  weekStartsOn: 1,
  streakRule: 'any',
  sound: true,
  haptics: true,
}

export const DEFAULT_AREAS: Area[] = [
  { id: 'saude', name: 'Saúde', icon: '💪', color: 'green' },
  { id: 'mente', name: 'Mente', icon: '🧠', color: 'violet' },
  { id: 'carreira', name: 'Carreira e estudos', icon: '💼', color: 'blue' },
  { id: 'financas', name: 'Finanças', icon: '💰', color: 'yellow' },
  { id: 'pessoal', name: 'Pessoal', icon: '✨', color: 'magenta' },
]

export const DEFAULT_REWARDS: Reward[] = [
  { id: 'r-serie', title: 'Episódio da minha série', icon: '📺', cost: 120 },
  { id: 'r-doce', title: 'Sobremesa especial', icon: '🍰', cost: 200 },
  { id: 'r-game', title: '1 hora de videogame', icon: '🎮', cost: 150 },
  { id: 'r-folga', title: 'Tarde livre sem culpa', icon: '🏖️', cost: 600 },
]

export function initialData(): AppData {
  return {
    goals: [],
    logs: {},
    tasks: [],
    areas: DEFAULT_AREAS.map((a) => ({ ...a })),
    days: {},
    rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
    purchases: [],
    unlocked: {},
    settings: { ...DEFAULT_SETTINGS },
    timer: null,
    onboarded: false,
    lastSeenLevel: 1,
  }
}

export interface GoalTemplate {
  key: string
  hint: string
  input: GoalInput
}

const items = (...labels: string[]): ChecklistItem[] => labels.map((label, i) => ({ id: `t${i}`, label }))

const base = (patch: Partial<GoalInput> & Pick<GoalInput, 'title' | 'icon' | 'color' | 'metric'>): GoalInput => ({
  areaId: null,
  period: 'day',
  target: 1,
  days: [...ALL_DAYS],
  difficulty: 2,
  unit: '',
  step: 1,
  checklist: [],
  why: '',
  ...patch,
})

export const GOAL_TEMPLATES: GoalTemplate[] = [
  { key: 'gym', hint: '4× por semana', input: base({ title: 'Treinar na academia', icon: '🏋️', color: 'orange', metric: 'check', period: 'week', target: 4, areaId: 'saude' }) },
  { key: 'water', hint: '8 copos por dia', input: base({ title: 'Beber água', icon: '💧', color: 'blue', metric: 'count', target: 8, unit: 'copos', difficulty: 1, areaId: 'saude' }) },
  { key: 'read', hint: '20 páginas por dia', input: base({ title: 'Ler', icon: '📚', color: 'violet', metric: 'count', target: 20, unit: 'páginas', step: 5, areaId: 'mente' }) },
  { key: 'meditate', hint: '10 min por dia', input: base({ title: 'Meditar', icon: '🧘', color: 'aqua', metric: 'time', target: 10, difficulty: 1, areaId: 'mente' }) },
  { key: 'study', hint: '10h por semana', input: base({ title: 'Estudar', icon: '🎓', color: 'blue', metric: 'time', period: 'week', target: 600, difficulty: 3, areaId: 'carreira' }) },
  { key: 'run', hint: '15 km por semana', input: base({ title: 'Correr', icon: '🏃', color: 'green', metric: 'count', period: 'week', target: 15, unit: 'km', areaId: 'saude' }) },
  { key: 'strength', hint: 'Checklist · seg, qua e sex', input: base({ title: 'Treino de força', icon: '💪', color: 'red', metric: 'checklist', target: 4, days: [1, 3, 5], difficulty: 3, areaId: 'saude', checklist: items('Agachamento', 'Supino', 'Remada', 'Prancha') }) },
  { key: 'morning', hint: 'Checklist diário', input: base({ title: 'Rotina matinal', icon: '🌅', color: 'yellow', metric: 'checklist', target: 4, difficulty: 1, areaId: 'pessoal', checklist: items('Arrumar a cama', 'Beber um copo de água', 'Alongar 5 minutos', 'Planejar o dia') }) },
  { key: 'sleep', hint: 'Todos os dias', input: base({ title: 'Dormir antes das 23h', icon: '😴', color: 'violet', metric: 'check', areaId: 'saude' }) },
  { key: 'focus', hint: 'Dias úteis', input: base({ title: 'Bloco de foco sem celular', icon: '🎯', color: 'magenta', metric: 'time', target: 50, days: [...WEEKDAYS_ONLY], areaId: 'carreira' }) },
  { key: 'save', hint: '1× por semana', input: base({ title: 'Guardar dinheiro', icon: '💰', color: 'yellow', metric: 'check', period: 'week', target: 1, difficulty: 1, areaId: 'financas' }) },
  { key: 'journal', hint: 'Todos os dias', input: base({ title: 'Escrever no diário', icon: '✍️', color: 'aqua', metric: 'check', difficulty: 1, areaId: 'mente' }) },
]

export const EMOJI_CHOICES = [
  '🏋️', '💪', '🏃', '🚴', '🧘', '🤸', '⚽', '🏊',
  '💧', '🥗', '🍎', '😴', '🦷', '💊', '🚭', '🧠',
  '📚', '🎓', '✍️', '💻', '🎯', '🗣️', '🎸', '🎨',
  '💰', '📈', '🧾', '🏠', '🧹', '🌱', '🐶', '❤️',
  '🙏', '😊', '📵', '🌅', '☀️', '🌙', '⏰', '✅',
  '⭐', '🔥', '🚀', '🏆', '🎮', '📺', '🍰', '🏖️',
]
