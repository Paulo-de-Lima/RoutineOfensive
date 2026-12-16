/** Estado efêmero de feedback visual (não é salvo): XP flutuante, toasts e subida de nível. */
import { create } from 'zustand'
import { msUntilNextDay, todayKey, type DateKey } from '@/lib/date'
import { uid } from '@/lib/utils'

export type FloatTone = 'xp' | 'coin' | 'neutral'
export type ToastTone = 'default' | 'success' | 'achievement' | 'level' | 'streak' | 'danger'

export interface FloatItem {
  id: string
  text: string
  x: number
  y: number
  tone: FloatTone
}

export interface ToastItem {
  id: string
  title: string
  description?: string
  tone: ToastTone
  icon?: string
  action?: { label: string; onClick: () => void }
  duration: number
}

export interface LevelUpInfo {
  level: number
  title: string
  /** Capítulo da Jornada liberado junto com o nível. */
  chapter: number | null
}

interface FxState {
  today: DateKey
  floats: FloatItem[]
  toasts: ToastItem[]
  levelUp: LevelUpInfo | null
  refreshToday: () => void
  float: (text: string, origin: { x: number; y: number } | null, tone?: FloatTone) => void
  removeFloat: (id: string) => void
  toast: (toast: Omit<ToastItem, 'id' | 'tone' | 'duration'> & Partial<Pick<ToastItem, 'tone' | 'duration'>>) => string
  dismissToast: (id: string) => void
  showLevelUp: (info: LevelUpInfo) => void
  closeLevelUp: () => void
}

export const useFx = create<FxState>()((set) => ({
  today: todayKey(),
  floats: [],
  toasts: [],
  levelUp: null,

  refreshToday: () => set((s) => (s.today === todayKey() ? s : { today: todayKey() })),

  float: (text, origin, tone = 'xp') => {
    const id = uid()
    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? window.innerHeight / 2
    set((s) => ({ floats: [...s.floats.slice(-6), { id, text, x, y, tone }] }))
  },
  removeFloat: (id) => set((s) => ({ floats: s.floats.filter((f) => f.id !== id) })),

  toast: (toast) => {
    const id = uid()
    set((s) => ({ toasts: [...s.toasts.slice(-3), { tone: 'default', duration: 4200, ...toast, id }] }))
    return id
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  showLevelUp: (info) => set({ levelUp: info }),
  closeLevelUp: () => set({ levelUp: null }),
}))

/** Mantém a data de "hoje" atualizada (virada da meia-noite e volta para a aba). */
export function startClock(): () => void {
  let timeout: ReturnType<typeof setTimeout>
  const refresh = () => useFx.getState().refreshToday()
  const schedule = () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      refresh()
      schedule()
    }, msUntilNextDay() + 500)
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      refresh()
      schedule()
    }
  }
  schedule()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', onVisible)
  return () => {
    clearTimeout(timeout)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('focus', onVisible)
  }
}

export const useToday = () => useFx((s) => s.today)

/** Ponto central de um elemento (origem do XP flutuante). */
export function originOf(el: Element | null | undefined): { x: number; y: number } | null {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top }
}
