import { useCallback } from 'react'
import type { DateKey } from '@/lib/date'
import { computeSingleDay, type DayStats } from '@/domain/engine'
import { PERFECT_DAY_BONUS, TASK_XP } from '@/domain/xp'
import { celebrate, sfx, vibrate } from '@/lib/feedback'
import { engineInputOf, useAppStore } from '@/store/appStore'
import { originOf, useFx } from '@/store/fxStore'

function goalDone(day: DayStats, goalId: string): boolean {
  const daily = day.dailies.find((d) => d.goal.id === goalId) ?? day.extras.find((d) => d.goal.id === goalId)
  if (daily) return daily.done && !daily.skipped
  return day.weekly.find((w) => w.result.goal.id === goalId)?.result.done ?? false
}

/**
 * Envolve uma alteração de registro com feedback: XP flutuante, som, vibração e
 * comemoração de dia perfeito. Calcula o dia antes e depois para saber o que mudou.
 */
export function useLogAction() {
  return useCallback((date: DateKey, goalId: string, origin: Element | null, mutate: () => void) => {
    const today = useFx.getState().today
    const before = computeSingleDay(engineInputOf(useAppStore.getState()), date, today)
    mutate()
    const after = computeSingleDay(engineInputOf(useAppStore.getState()), date, today)
    const fx = useFx.getState()
    const xpDelta = after.xp - before.xp

    if (xpDelta !== 0) fx.float(`${xpDelta > 0 ? '+' : ''}${xpDelta} XP`, originOf(origin), xpDelta > 0 ? 'xp' : 'neutral')

    const wasDone = goalDone(before, goalId)
    const isDone = goalDone(after, goalId)
    if (!before.perfect && after.perfect) {
      sfx.fanfare()
      vibrate([18, 40, 18])
      celebrate('small')
      fx.toast({
        title: 'Dia perfeito!',
        description: `Todas as metas de ${date === today ? 'hoje' : 'do dia'} concluídas. +${PERFECT_DAY_BONUS} XP de bônus.`,
        tone: 'success',
        icon: 'star',
      })
    } else if (!wasDone && isDone) {
      sfx.complete()
      vibrate(18)
    } else if (xpDelta < 0 || (wasDone && !isDone)) {
      sfx.undo()
      vibrate(6)
    } else {
      sfx.tick()
      vibrate(8)
    }
  }, [])
}

/** Alterna uma tarefa com feedback. */
export function useToggleTask() {
  return useCallback((taskId: string, origin: Element | null) => {
    const store = useAppStore.getState()
    const task = store.tasks.find((t) => t.id === taskId)
    if (!task) return
    store.toggleTask(taskId)
    const xp = TASK_XP[task.priority]
    if (!task.done) {
      useFx.getState().float(`+${xp} XP`, originOf(origin))
      sfx.complete()
      vibrate(14)
    } else {
      useFx.getState().float(`-${xp} XP`, originOf(origin), 'neutral')
      sfx.undo()
    }
  }, [])
}
