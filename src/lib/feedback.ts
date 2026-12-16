/**
 * Sons sintetizados (Web Audio, sem arquivos), vibração e confete.
 * Tudo respeita as preferências do usuário e `prefers-reduced-motion`.
 */
import { useAppStore } from '@/store/appStore'
import type Confetti from 'canvas-confetti'

type Wave = OscillatorType

let ctx: AudioContext | null = null

function createContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  return ctx
}

function audio(): AudioContext | null {
  const ac = createContext()
  if (ac?.state === 'suspended') void ac.resume()
  return ac
}

/**
 * Criar o AudioContext é caro (centenas de ms em alguns aparelhos). Ele é criado
 * em segundo plano, quando o navegador está ocioso, e "destravado" no primeiro
 * toque — assim o primeiro clique não congela a tela.
 */
export function prepareAudio(): void {
  if (typeof window === 'undefined') return
  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500))
  idle(() => {
    if (soundOn()) createContext()
  })
  const unlock = () => {
    if (soundOn()) audio()
    window.removeEventListener('pointerdown', unlock, true)
  }
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
}

/** Roda depois que a tela já foi atualizada (o som nunca atrasa a resposta visual). */
function afterPaint(fn: () => void) {
  requestAnimationFrame(() => setTimeout(fn, 0))
}

function tone(freq: number, start: number, duration: number, wave: Wave = 'sine', gain = 0.07) {
  afterPaint(() => playTone(freq, start, duration, wave, gain))
}

function playTone(freq: number, start: number, duration: number, wave: Wave, gain: number) {
  const ac = audio()
  if (!ac) return
  const t0 = ac.currentTime + start
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, t0)
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(amp).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

const soundOn = () => useAppStore.getState().settings.sound
const hapticsOn = () => useAppStore.getState().settings.haptics

export const sfx = {
  tick() {
    if (soundOn()) tone(880, 0, 0.06, 'triangle', 0.04)
  },
  undo() {
    if (soundOn()) tone(392, 0, 0.09, 'sine', 0.05)
  },
  complete() {
    if (!soundOn()) return
    tone(659.25, 0, 0.12, 'triangle', 0.06)
    tone(987.77, 0.08, 0.22, 'triangle', 0.06)
  },
  fanfare() {
    if (!soundOn()) return
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.06))
    tone(1318.5, 0.38, 0.45, 'sine', 0.04)
  },
  coin() {
    if (!soundOn()) return
    tone(987.77, 0, 0.07, 'square', 0.03)
    tone(1318.5, 0.06, 0.24, 'square', 0.03)
  },
}

export function vibrate(pattern: number | number[] = 12) {
  if (!hapticsOn()) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* alguns navegadores bloqueiam fora de gestos do usuário */
  }
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const CONFETTI_COLORS = ['#f47230', '#f2a600', '#6a4ce2', '#00b894', '#257de0', '#ee7fac']

/** O confete só é baixado na primeira comemoração (fica fora do carregamento inicial). */
let confettiLib: Promise<typeof Confetti> | null = null
const loadConfetti = () => (confettiLib ??= import('canvas-confetti').then((m) => m.default))

export function celebrate(kind: 'small' | 'big' = 'small') {
  if (reducedMotion()) return
  void loadConfetti()
    .then((confetti) => {
      if (kind === 'small') {
        void confetti({ particleCount: 70, spread: 70, startVelocity: 38, origin: { y: 0.7 }, colors: CONFETTI_COLORS, scalar: 0.9 })
        return
      }
      const end = Date.now() + 900
      const frame = () => {
        void confetti({ particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: CONFETTI_COLORS })
        void confetti({ particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: CONFETTI_COLORS })
        if (Date.now() < end) requestAnimationFrame(frame)
      }
      frame()
    })
    .catch(() => {
      // sem rede e sem cache: a comemoração é só visual, segue sem confete
      confettiLib = null
    })
}
