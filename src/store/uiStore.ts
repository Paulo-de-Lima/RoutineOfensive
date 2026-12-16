/** Estado de interface compartilhado: quais janelas estão abertas. */
import { create } from 'zustand'
import type { DateKey } from '@/lib/date'
import type { GoalInput } from '@/domain/types'

interface GoalFormState {
  open: boolean
  goalId: string | null
  preset: GoalInput | null
}

interface UiState {
  goalForm: GoalFormState
  daySheet: { goalId: string; date: DateKey } | null
  taskEditor: string | null
  /** Capítulo da Jornada aberto no leitor. */
  chapter: number | null
  openNewGoal: (preset?: GoalInput | null) => void
  openEditGoal: (goalId: string) => void
  closeGoalForm: () => void
  openDaySheet: (goalId: string, date: DateKey) => void
  closeDaySheet: () => void
  openTaskEditor: (taskId: string) => void
  closeTaskEditor: () => void
  openChapter: (n: number) => void
  closeChapter: () => void
}

export const useUi = create<UiState>()((set) => ({
  goalForm: { open: false, goalId: null, preset: null },
  daySheet: null,
  taskEditor: null,
  chapter: null,
  openNewGoal: (preset = null) => set({ goalForm: { open: true, goalId: null, preset } }),
  openEditGoal: (goalId) => set({ goalForm: { open: true, goalId, preset: null }, daySheet: null }),
  closeGoalForm: () => set((s) => ({ goalForm: { ...s.goalForm, open: false } })),
  openDaySheet: (goalId, date) => set({ daySheet: { goalId, date } }),
  closeDaySheet: () => set({ daySheet: null }),
  openTaskEditor: (taskId) => set({ taskEditor: taskId }),
  closeTaskEditor: () => set({ taskEditor: null }),
  openChapter: (n) => set({ chapter: n }),
  closeChapter: () => set({ chapter: null }),
}))
