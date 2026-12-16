import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { todayKey, type DateKey } from '@/lib/date'
import { uid } from '@/lib/utils'
import { pendingUnlocks } from '@/domain/achievements'
import { initialData } from '@/domain/defaults'
import { computeEngine, type EngineInput } from '@/domain/engine'
import { applyGoalEdit, createGoal, currentRule } from '@/domain/goals'
import { sanitizeData } from '@/domain/sanitize'
import type {
  AppData,
  Area,
  DayEntry,
  GoalInput,
  GoalLog,
  Mood,
  Reward,
  Settings,
  Task,
} from '@/domain/types'
import { SHIELD_COST } from '@/domain/xp'

export const STORAGE_KEY = 'rotina-ofensiva'

export interface TimerResult {
  goalId: string
  date: DateKey
  minutes: number
}

export interface AppActions {
  addGoal: (input: GoalInput) => string
  updateGoal: (id: string, input: GoalInput) => void
  archiveGoal: (id: string) => void
  restoreGoal: (id: string) => void
  deleteGoal: (id: string) => void
  moveGoal: (id: string, direction: -1 | 1) => void

  setValue: (goalId: string, date: DateKey, value: number) => void
  toggleCheck: (goalId: string, date: DateKey) => void
  toggleChecklistItem: (goalId: string, date: DateKey, itemId: string) => void
  setSkipped: (goalId: string, date: DateKey, skipped: boolean) => void

  startTimer: (goalId: string, date: DateKey) => TimerResult | null
  stopTimer: (minutesOverride?: number) => TimerResult | null
  cancelTimer: () => void

  addTask: (task: Pick<Task, 'title'> & Partial<Omit<Task, 'id' | 'createdAt'>>) => string
  updateTask: (id: string, patch: Partial<Omit<Task, 'id'>>) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void

  setMood: (date: DateKey, mood: Mood | undefined) => void
  setNote: (date: DateKey, note: string) => void
  setRest: (date: DateKey, rest: boolean) => void

  addArea: (area: Omit<Area, 'id'>) => void
  updateArea: (id: string, patch: Partial<Omit<Area, 'id'>>) => void
  deleteArea: (id: string) => void

  addReward: (reward: Omit<Reward, 'id'>) => void
  updateReward: (id: string, patch: Partial<Omit<Reward, 'id'>>) => void
  deleteReward: (id: string) => void
  buyReward: (rewardId: string) => void
  buyShield: () => void

  unlock: (ids: string[]) => void
  setLastSeenLevel: (level: number) => void
  markChapterRead: (n: number) => void
  updateSettings: (patch: Partial<Settings>) => void
  completeOnboarding: (name: string, goals: GoalInput[]) => void
  replaceData: (data: AppData) => void
  resetAll: () => void
}

export type AppState = AppData & AppActions

/* ------------------------------------------------------------------ */

const hasContent = (log: GoalLog) => log.value > 0 || !!log.skipped || !!log.checked?.length

function updateLog(
  logs: AppData['logs'],
  date: DateKey,
  goalId: string,
  fn: (prev: GoalLog | undefined) => GoalLog | null,
): AppData['logs'] {
  const day = { ...(logs[date] ?? {}) }
  const next = fn(day[goalId])
  if (next && hasContent(next)) day[goalId] = next
  else delete day[goalId]
  const out = { ...logs }
  if (Object.keys(day).length) out[date] = day
  else delete out[date]
  return out
}

function updateDay(days: AppData['days'], date: DateKey, patch: Partial<DayEntry>): AppData['days'] {
  const entry: DayEntry = { ...(days[date] ?? {}), ...patch }
  if (!entry.mood) delete entry.mood
  if (!entry.note?.trim()) delete entry.note
  if (!entry.rest) delete entry.rest
  const out = { ...days }
  if (Object.keys(entry).length) out[date] = entry
  else delete out[date]
  return out
}

export function engineInputOf(data: Pick<AppData, 'goals' | 'logs' | 'tasks' | 'days' | 'purchases' | 'unlocked' | 'settings'>): EngineInput {
  return {
    goals: data.goals,
    logs: data.logs,
    tasks: data.tasks,
    days: data.days,
    purchases: data.purchases,
    unlocked: data.unlocked,
    weekStartsOn: data.settings.weekStartsOn,
    streakRule: data.settings.streakRule,
  }
}

/** Ao importar/carregar dados, marca conquistas e nível já atingidos sem disparar comemorações. */
export function settleGamification(data: AppData, today: DateKey = todayKey()): AppData {
  const engine = computeEngine(engineInputOf(data), today)
  const unlocked = { ...data.unlocked }
  for (const def of pendingUnlocks(engine)) unlocked[def.id] = Date.now()
  const settled = computeEngine(engineInputOf({ ...data, unlocked }), today)
  return { ...data, unlocked, lastSeenLevel: Math.max(data.lastSeenLevel, settled.level.level) }
}

function pickData(state: AppState): AppData {
  return {
    goals: state.goals,
    logs: state.logs,
    tasks: state.tasks,
    areas: state.areas,
    days: state.days,
    rewards: state.rewards,
    purchases: state.purchases,
    unlocked: state.unlocked,
    settings: state.settings,
    timer: state.timer,
    onboarded: state.onboarded,
    lastSeenLevel: state.lastSeenLevel,
    storyRead: state.storyRead,
  }
}

/* ------------------------------------------------------------------ */

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      /* Metas ---------------------------------------------------------- */
      addGoal: (input) => {
        const order = get().goals.reduce((max, g) => Math.max(max, g.order), -1) + 1
        const goal = createGoal(input, todayKey(), order)
        set((s) => ({ goals: [...s.goals, goal] }))
        return goal.id
      },

      updateGoal: (id, input) => {
        const today = todayKey()
        set((s) => {
          const goal = s.goals.find((g) => g.id === id)
          if (!goal) return s
          const edited = applyGoalEdit(goal, input, today)
          let logs = s.logs
          // Se a forma de medir mudou, o registro de hoje deixa de fazer sentido.
          if (currentRule(goal).metric !== currentRule(edited).metric) {
            logs = updateLog(logs, today, id, () => null)
          }
          const timer = s.timer?.goalId === id && currentRule(edited).metric !== 'time' ? null : s.timer
          return { goals: s.goals.map((g) => (g.id === id ? edited : g)), logs, timer }
        })
      },

      archiveGoal: (id) =>
        set((s) => ({
          goals: s.goals.map((g) => (g.id === id ? { ...g, archivedAt: todayKey() } : g)),
          timer: s.timer?.goalId === id ? null : s.timer,
        })),

      restoreGoal: (id) => set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, archivedAt: null } : g)) })),

      deleteGoal: (id) =>
        set((s) => {
          const logs: AppData['logs'] = {}
          for (const [date, day] of Object.entries(s.logs)) {
            if (!(id in day)) {
              logs[date] = day
              continue
            }
            const rest = { ...day }
            delete rest[id]
            if (Object.keys(rest).length) logs[date] = rest
          }
          return {
            goals: s.goals.filter((g) => g.id !== id),
            logs,
            timer: s.timer?.goalId === id ? null : s.timer,
          }
        }),

      moveGoal: (id, direction) =>
        set((s) => {
          const sorted = [...s.goals].sort((a, b) => a.order - b.order)
          const index = sorted.findIndex((g) => g.id === id)
          const target = index + direction
          if (index < 0 || target < 0 || target >= sorted.length) return s
          ;[sorted[index], sorted[target]] = [sorted[target], sorted[index]]
          const orderMap = new Map(sorted.map((g, i) => [g.id, i]))
          return { goals: s.goals.map((g) => ({ ...g, order: orderMap.get(g.id) ?? g.order })) }
        }),

      /* Registros ------------------------------------------------------ */
      setValue: (goalId, date, value) =>
        set((s) => ({
          logs: updateLog(s.logs, date, goalId, (prev) => ({
            ...prev,
            value: Math.max(0, Math.round(value * 100) / 100),
            skipped: undefined,
            at: Date.now(),
          })),
        })),

      toggleCheck: (goalId, date) =>
        set((s) => ({
          logs: updateLog(s.logs, date, goalId, (prev) => ({
            value: prev && prev.value > 0 && !prev.skipped ? 0 : 1,
            at: Date.now(),
          })),
        })),

      toggleChecklistItem: (goalId, date, itemId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          if (!goal) return s
          const valid = new Set(goal.checklist.map((i) => i.id))
          return {
            logs: updateLog(s.logs, date, goalId, (prev) => {
              const current = new Set((prev?.checked ?? []).filter((c) => valid.has(c)))
              if (current.has(itemId)) current.delete(itemId)
              else current.add(itemId)
              const checked = goal.checklist.map((i) => i.id).filter((c) => current.has(c))
              return { value: checked.length, checked: checked.length ? checked : undefined, at: Date.now() }
            }),
          }
        }),

      setSkipped: (goalId, date, skipped) =>
        set((s) => ({
          logs: updateLog(s.logs, date, goalId, (prev) =>
            skipped ? { value: 0, skipped: true, at: Date.now() } : prev ? { ...prev, skipped: undefined, at: Date.now() } : null,
          ),
        })),

      /* Cronômetro ----------------------------------------------------- */
      startTimer: (goalId, date) => {
        const previous = get().timer ? get().stopTimer() : null
        set({ timer: { goalId, date, startedAt: Date.now() } })
        return previous
      },

      stopTimer: (minutesOverride) => {
        const timer = get().timer
        if (!timer) return null
        const minutes = Math.max(0, Math.round(minutesOverride ?? (Date.now() - timer.startedAt) / 60_000))
        set((s) => ({
          timer: null,
          logs:
            minutes > 0
              ? updateLog(s.logs, timer.date, timer.goalId, (prev) => ({
                  value: (prev && !prev.skipped ? prev.value : 0) + minutes,
                  at: Date.now(),
                }))
              : s.logs,
        }))
        return { goalId: timer.goalId, date: timer.date, minutes }
      },

      cancelTimer: () => set({ timer: null }),

      /* Tarefas -------------------------------------------------------- */
      addTask: (task) => {
        const id = uid()
        const done = task.done ?? false
        set((s) => ({
          tasks: [
            {
              id,
              title: task.title.trim(),
              notes: task.notes ?? '',
              due: task.due ?? null,
              priority: task.priority ?? 0,
              areaId: task.areaId ?? null,
              done,
              doneOn: done ? (task.doneOn ?? todayKey()) : null,
              createdAt: Date.now(),
            },
            ...s.tasks,
          ],
        }))
        return id
      },

      updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),

      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, done: !t.done, doneOn: t.done ? null : todayKey() } : t,
          ),
        })),

      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      /* Diário --------------------------------------------------------- */
      setMood: (date, mood) => set((s) => ({ days: updateDay(s.days, date, { mood }) })),
      setNote: (date, note) => set((s) => ({ days: updateDay(s.days, date, { note }) })),
      setRest: (date, rest) => set((s) => ({ days: updateDay(s.days, date, { rest }) })),

      /* Áreas ---------------------------------------------------------- */
      addArea: (area) => set((s) => ({ areas: [...s.areas, { ...area, id: uid() }] })),
      updateArea: (id, patch) => set((s) => ({ areas: s.areas.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
      deleteArea: (id) =>
        set((s) => ({
          areas: s.areas.filter((a) => a.id !== id),
          goals: s.goals.map((g) => (g.areaId === id ? { ...g, areaId: null } : g)),
          tasks: s.tasks.map((t) => (t.areaId === id ? { ...t, areaId: null } : t)),
        })),

      /* Loja ----------------------------------------------------------- */
      addReward: (reward) => set((s) => ({ rewards: [...s.rewards, { ...reward, id: uid() }] })),
      updateReward: (id, patch) => set((s) => ({ rewards: s.rewards.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      deleteReward: (id) => set((s) => ({ rewards: s.rewards.filter((r) => r.id !== id) })),

      buyReward: (rewardId) => {
        const reward = get().rewards.find((r) => r.id === rewardId)
        if (!reward) return
        set((s) => ({
          purchases: [
            ...s.purchases,
            { id: uid(), kind: 'reward', rewardId, title: reward.title, icon: reward.icon, cost: reward.cost, date: todayKey(), at: Date.now() },
          ],
        }))
      },

      buyShield: () =>
        set((s) => ({
          purchases: [
            ...s.purchases,
            { id: uid(), kind: 'shield', rewardId: null, title: 'Escudo de ofensiva', icon: 'shield', cost: SHIELD_COST, date: todayKey(), at: Date.now() },
          ],
        })),

      /* Gamificação e preferências -------------------------------------- */
      unlock: (ids) =>
        set((s) => {
          const unlocked = { ...s.unlocked }
          for (const id of ids) unlocked[id] ??= Date.now()
          return { unlocked }
        }),

      setLastSeenLevel: (level) => set({ lastSeenLevel: level }),
      markChapterRead: (n) => set((s) => (n > s.storyRead ? { storyRead: n } : s)),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      completeOnboarding: (name, goals) => {
        const today = todayKey()
        set((s) => ({
          onboarded: true,
          settings: { ...s.settings, name: name.trim().slice(0, 40) },
          goals: [...s.goals, ...goals.map((input, i) => createGoal(input, today, s.goals.length + i))],
        }))
      },

      replaceData: (data) => set({ ...settleGamification(sanitizeData(data)) }),

      resetAll: () => set({ ...initialData() }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => pickData(state),
      merge: (persisted, current) => ({ ...current, ...sanitizeData(persisted) }),
    },
  ),
)

export function getAppData(): AppData {
  return pickData(useAppStore.getState())
}
