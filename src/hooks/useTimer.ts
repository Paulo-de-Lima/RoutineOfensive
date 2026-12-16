import { useCallback, useSyncExternalStore } from 'react'
import type { DateKey } from '@/lib/date'
import { sfx } from '@/lib/feedback'
import { formatMinutes } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useFx } from '@/store/fxStore'
import { useLongTimer } from '@/store/timerStore'
import { useLogAction } from './useLogAction'

/* Relógio compartilhado: um único intervalo de 1 s para todos os cronômetros
   da tela, ativo só enquanto houver alguém ouvindo. */
const clockListeners = new Set<() => void>()
let clockNow = Date.now()
let clockId: ReturnType<typeof setInterval> | undefined

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener)
  if (clockListeners.size === 1) {
    clockNow = Date.now()
    clockId = setInterval(() => {
      clockNow = Date.now()
      clockListeners.forEach((l) => l())
    }, 1000)
  }
  return () => {
    clockListeners.delete(listener)
    if (clockListeners.size === 0) clearInterval(clockId)
  }
}
const subscribeNothing = () => () => {}
const readClock = () => clockNow

/** Horário atual, atualizado a cada segundo enquanto `enabled`. */
export function useNow(enabled: boolean): number {
  return useSyncExternalStore(enabled ? subscribeClock : subscribeNothing, readClock)
}

const LONG_TIMER_MINUTES = 240

export function useTimerControls() {
  const logAction = useLogAction()

  const commit = useCallback(
    (minutes?: number, origin: Element | null = null) => {
      const timer = useAppStore.getState().timer
      if (!timer) return
      const goal = useAppStore.getState().goals.find((g) => g.id === timer.goalId)
      let logged = 0
      logAction(timer.date, timer.goalId, origin, () => {
        logged = useAppStore.getState().stopTimer(minutes)?.minutes ?? 0
      })
      if (logged === 0) {
        useFx.getState().toast({ title: 'Cronômetro parado', description: 'Menos de 1 minuto — nada foi registrado.', icon: '⏱️' })
      } else {
        useFx.getState().toast({ title: `${formatMinutes(logged)} registrados`, description: goal ? `em ${goal.title}` : undefined, icon: '⏱️', tone: 'success' })
      }
    },
    [logAction],
  )

  const stop = useCallback(
    (origin: Element | null = null) => {
      const timer = useAppStore.getState().timer
      if (!timer) return
      const minutes = Math.round((Date.now() - timer.startedAt) / 60_000)
      if (minutes > LONG_TIMER_MINUTES) {
        useLongTimer.getState().ask(minutes)
        return
      }
      commit(undefined, origin)
    },
    [commit],
  )

  const start = useCallback((goalId: string, date: DateKey) => {
    const store = useAppStore.getState()
    const previous = store.startTimer(goalId, date)
    sfx.tick()
    if (previous && previous.minutes > 0) {
      const goal = store.goals.find((g) => g.id === previous.goalId)
      useFx.getState().toast({
        title: `${formatMinutes(previous.minutes)} registrados`,
        description: goal ? `O cronômetro de ${goal.title} foi encerrado para iniciar outro.` : undefined,
        icon: '⏱️',
      })
    }
  }, [])

  const cancel = useCallback(() => useAppStore.getState().cancelTimer(), [])

  return { start, stop, commit, cancel }
}
