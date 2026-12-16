import { create } from 'zustand'

/** Pergunta de confirmação quando o cronômetro ficou ligado por muito tempo. */
interface LongTimerState {
  minutes: number | null
  ask: (minutes: number) => void
  close: () => void
}

export const useLongTimer = create<LongTimerState>()((set) => ({
  minutes: null,
  ask: (minutes) => set({ minutes }),
  close: () => set({ minutes: null }),
}))
