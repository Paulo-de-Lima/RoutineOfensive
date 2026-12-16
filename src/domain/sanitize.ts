/**
 * Valida e normaliza dados vindos do armazenamento local ou de um backup importado.
 * Qualquer campo inválido é descartado ou trocado pelo padrão — o app nunca quebra
 * por causa de um JSON corrompido.
 */
import { isValidKey, todayKey } from '@/lib/date'
import { COLOR_KEYS } from './goals'
import { DEFAULT_SETTINGS, initialData } from './defaults'
import type {
  ActiveTimer,
  AppData,
  Area,
  ChecklistItem,
  ColorKey,
  DayEntry,
  DayLogs,
  Difficulty,
  Goal,
  GoalLog,
  GoalRule,
  Mood,
  Priority,
  Purchase,
  Reward,
  Settings,
  Task,
} from './types'

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const color = (v: unknown, fallback: ColorKey = 'blue'): ColorKey =>
  COLOR_KEYS.includes(v as ColorKey) ? (v as ColorKey) : fallback
const dateKey = (v: unknown, fallback: string): string => (isValidKey(v) ? v : fallback)
const nullableKey = (v: unknown): string | null => (isValidKey(v) ? v : null)
const difficulty = (v: unknown): Difficulty => (v === 1 || v === 2 || v === 3 ? v : 2)
const priority = (v: unknown): Priority => (v === 0 || v === 1 || v === 2 || v === 3 ? v : 0)

function sanitizeRule(raw: unknown, fallbackFrom: string): GoalRule | null {
  if (!isObj(raw)) return null
  const metric = ['check', 'count', 'time', 'checklist'].includes(raw.metric as string)
    ? (raw.metric as GoalRule['metric'])
    : null
  if (!metric) return null
  const period = raw.period === 'week' ? 'week' : 'day'
  const days = arr(raw.days).filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
  return {
    from: dateKey(raw.from, fallbackFrom),
    metric,
    period: metric === 'checklist' ? 'day' : period,
    target: Math.max(1, Math.round(num(raw.target, 1))),
    days: days.length ? [...new Set(days)].sort() : [0, 1, 2, 3, 4, 5, 6],
    difficulty: difficulty(raw.difficulty),
  }
}

function sanitizeGoal(raw: unknown, index: number): Goal | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  const title = str(raw.title).trim()
  if (!id || !title) return null
  const createdAt = dateKey(raw.createdAt, todayKey())
  const rules = arr(raw.rules)
    .map((r) => sanitizeRule(r, createdAt))
    .filter((r): r is GoalRule => r !== null)
    .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
  if (rules.length === 0) return null
  rules[0] = { ...rules[0], from: createdAt < rules[0].from ? createdAt : rules[0].from }
  const checklist: ChecklistItem[] = arr(raw.checklist)
    .filter(isObj)
    .map((i) => ({ id: str(i.id), label: str(i.label).trim() }))
    .filter((i) => i.id && i.label)
  return {
    id,
    title,
    icon: str(raw.icon, 'target') || 'target',
    color: color(raw.color),
    areaId: typeof raw.areaId === 'string' ? raw.areaId : null,
    unit: str(raw.unit),
    step: Math.max(1, Math.round(num(raw.step, 1))),
    checklist,
    why: str(raw.why),
    createdAt: rules[0].from,
    archivedAt: nullableKey(raw.archivedAt),
    order: num(raw.order, index),
    rules,
  }
}

function sanitizeLogs(raw: unknown): Record<string, DayLogs> {
  const out: Record<string, DayLogs> = {}
  if (!isObj(raw)) return out
  for (const [date, entries] of Object.entries(raw)) {
    if (!isValidKey(date) || !isObj(entries)) continue
    const day: DayLogs = {}
    for (const [goalId, log] of Object.entries(entries)) {
      if (!isObj(log)) continue
      const entry: GoalLog = { value: Math.max(0, num(log.value)), at: num(log.at, Date.now()) }
      const checked = arr(log.checked).filter((c): c is string => typeof c === 'string')
      if (checked.length) entry.checked = checked
      if (log.skipped === true) entry.skipped = true
      if (entry.value > 0 || entry.skipped || entry.checked) day[goalId] = entry
    }
    if (Object.keys(day).length) out[date] = day
  }
  return out
}

function sanitizeTask(raw: unknown): Task | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  const title = str(raw.title).trim()
  if (!id || !title) return null
  const done = bool(raw.done)
  return {
    id,
    title,
    notes: str(raw.notes),
    due: nullableKey(raw.due),
    priority: priority(raw.priority),
    areaId: typeof raw.areaId === 'string' ? raw.areaId : null,
    done,
    doneOn: done ? nullableKey(raw.doneOn) ?? todayKey() : null,
    createdAt: num(raw.createdAt, Date.now()),
  }
}

function sanitizeArea(raw: unknown): Area | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  const name = str(raw.name).trim()
  if (!id || !name) return null
  return { id, name, icon: str(raw.icon, 'sparkles') || 'sparkles', color: color(raw.color, 'violet') }
}

function sanitizeDays(raw: unknown): Record<string, DayEntry> {
  const out: Record<string, DayEntry> = {}
  if (!isObj(raw)) return out
  for (const [date, entry] of Object.entries(raw)) {
    if (!isValidKey(date) || !isObj(entry)) continue
    const day: DayEntry = {}
    const mood = entry.mood
    if (mood === 1 || mood === 2 || mood === 3 || mood === 4 || mood === 5) day.mood = mood as Mood
    const note = str(entry.note)
    if (note.trim()) day.note = note
    if (entry.rest === true) day.rest = true
    if (Object.keys(day).length) out[date] = day
  }
  return out
}

function sanitizeReward(raw: unknown): Reward | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  const title = str(raw.title).trim()
  if (!id || !title) return null
  return { id, title, icon: str(raw.icon, 'gift') || 'gift', cost: Math.max(1, Math.round(num(raw.cost, 100))) }
}

function sanitizePurchase(raw: unknown): Purchase | null {
  if (!isObj(raw)) return null
  const id = str(raw.id)
  if (!id || !isValidKey(raw.date)) return null
  return {
    id,
    kind: raw.kind === 'shield' ? 'shield' : 'reward',
    rewardId: typeof raw.rewardId === 'string' ? raw.rewardId : null,
    title: str(raw.title, 'Recompensa'),
    icon: str(raw.icon, 'gift'),
    cost: Math.max(0, Math.round(num(raw.cost))),
    date: raw.date as string,
    at: num(raw.at, Date.now()),
  }
}

function sanitizeSettings(raw: unknown): Settings {
  const s = isObj(raw) ? raw : {}
  return {
    name: str(s.name).slice(0, 40),
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system',
    weekStartsOn: s.weekStartsOn === 0 ? 0 : DEFAULT_SETTINGS.weekStartsOn,
    streakRule: s.streakRule === 'half' || s.streakRule === 'all' ? s.streakRule : 'any',
    sound: bool(s.sound, DEFAULT_SETTINGS.sound),
    haptics: bool(s.haptics, DEFAULT_SETTINGS.haptics),
  }
}

function sanitizeTimer(raw: unknown): ActiveTimer | null {
  if (!isObj(raw)) return null
  const goalId = str(raw.goalId)
  if (!goalId || !isValidKey(raw.date)) return null
  const startedAt = num(raw.startedAt)
  if (!startedAt) return null
  return { goalId, date: raw.date as string, startedAt }
}

function list<T>(raw: unknown, fn: (v: unknown, i: number) => T | null): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  arr(raw).forEach((v, i) => {
    const item = fn(v, i)
    if (!item) return
    const id = (item as { id?: string }).id
    if (id) {
      if (seen.has(id)) return
      seen.add(id)
    }
    out.push(item)
  })
  return out
}

export function sanitizeData(raw: unknown): AppData {
  const base = initialData()
  if (!isObj(raw)) return base
  const unlocked: Record<string, number> = {}
  if (isObj(raw.unlocked)) {
    for (const [id, at] of Object.entries(raw.unlocked)) if (typeof at === 'number') unlocked[id] = at
  }
  const goals = list(raw.goals, sanitizeGoal)
  const goalIds = new Set(goals.map((g) => g.id))
  const timer = sanitizeTimer(raw.timer)
  return {
    goals,
    logs: sanitizeLogs(raw.logs),
    tasks: list(raw.tasks, (v) => sanitizeTask(v)),
    areas: Array.isArray(raw.areas) ? list(raw.areas, (v) => sanitizeArea(v)) : base.areas,
    days: sanitizeDays(raw.days),
    rewards: Array.isArray(raw.rewards) ? list(raw.rewards, (v) => sanitizeReward(v)) : base.rewards,
    purchases: list(raw.purchases, (v) => sanitizePurchase(v)),
    unlocked,
    settings: sanitizeSettings(raw.settings),
    timer: timer && goalIds.has(timer.goalId) ? timer : null,
    onboarded: bool(raw.onboarded, goals.length > 0),
    lastSeenLevel: Math.max(1, Math.round(num(raw.lastSeenLevel, 1))),
    storyRead: Math.max(0, Math.round(num(raw.storyRead, 0))),
  }
}

export const BACKUP_APP_ID = 'rotina-ofensiva'

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  version: number
  exportedAt: string
  data: AppData
}

/** Lê um arquivo de backup. Lança erro com mensagem amigável se for inválido. */
export function parseBackup(text: string): AppData {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  if (!isObj(json)) throw new Error('Formato de backup não reconhecido.')
  const payload = json.app === BACKUP_APP_ID && isObj(json.data) ? json.data : json
  if (!isObj(payload) || !Array.isArray(payload.goals)) {
    throw new Error('Este arquivo não parece ser um backup do Rotina Ofensiva.')
  }
  return sanitizeData(payload)
}
