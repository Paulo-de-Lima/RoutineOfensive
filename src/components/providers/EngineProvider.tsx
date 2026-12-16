import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { pendingUnlocks } from '@/domain/achievements'
import { chaptersBetween } from '@/domain/story'
import { computeEngine, type Engine } from '@/domain/engine'
import { celebrate, sfx } from '@/lib/feedback'
import { useAppStore } from '@/store/appStore'
import { EngineContext } from '@/store/engineContext'
import { useFx, useToday } from '@/store/fxStore'

export function EngineProvider({ children }: { children: ReactNode }) {
  const goals = useAppStore((s) => s.goals)
  const logs = useAppStore((s) => s.logs)
  const tasks = useAppStore((s) => s.tasks)
  const days = useAppStore((s) => s.days)
  const purchases = useAppStore((s) => s.purchases)
  const unlocked = useAppStore((s) => s.unlocked)
  const weekStartsOn = useAppStore((s) => s.settings.weekStartsOn)
  const streakRule = useAppStore((s) => s.settings.streakRule)
  const today = useToday()

  const engine = useMemo(
    () => computeEngine({ goals, logs, tasks, days, purchases, unlocked, weekStartsOn, streakRule }, today),
    [goals, logs, tasks, days, purchases, unlocked, weekStartsOn, streakRule, today],
  )

  return (
    <EngineContext.Provider value={engine}>
      <GamificationWatcher engine={engine} />
      {children}
    </EngineContext.Provider>
  )
}

/** Observa o motor e dispara as comemorações: conquistas, subida de nível e ofensiva estendida. */
function GamificationWatcher({ engine }: { engine: Engine }) {
  const streakRef = useRef<{ today: string; extended: boolean } | null>(null)

  useEffect(() => {
    const store = useAppStore.getState()
    const fx = useFx.getState()
    if (!store.onboarded) return

    // Conquistas novas (lidas do estado atual para não repetir em re-renderizações).
    const fresh = pendingUnlocks(engine).filter((a) => !store.unlocked[a.id])
    if (fresh.length) {
      store.unlock(fresh.map((a) => a.id))
      if (fresh.length <= 3) {
        for (const a of fresh) {
          fx.toast({ title: `Conquista: ${a.title}`, description: `${a.description} +${a.coins} moedas`, tone: 'achievement', icon: 'trophy' })
        }
      } else {
        const coins = fresh.reduce((acc, a) => acc + a.coins, 0)
        fx.toast({ title: `${fresh.length} conquistas desbloqueadas!`, description: `+${coins} moedas para a loja.`, tone: 'achievement', icon: 'trophy' })
      }
      sfx.fanfare()
      celebrate('small')
    }

    // Subida de nível.
    const level = engine.level.level
    if (level > store.lastSeenLevel) {
      const chapters = chaptersBetween(store.lastSeenLevel, level)
      store.setLastSeenLevel(level)
      fx.showLevelUp({ level, title: engine.level.title, chapter: chapters.at(-1)?.n ?? null })
      sfx.fanfare()
      celebrate('big')
    }

    // Ofensiva estendida hoje (primeira vez no dia em que o dia passa a contar).
    const prev = streakRef.current
    const extended = engine.streak.extendedToday
    if (prev && prev.today === engine.today && !prev.extended && extended) {
      fx.toast({
        title: `Ofensiva de ${engine.streak.current} ${engine.streak.current === 1 ? 'dia' : 'dias'}!`,
        description: engine.streak.current === 1 ? 'Começou uma nova sequência. Volte amanhã!' : 'Mais um dia garantido. Continue assim!',
        tone: 'streak',
        icon: 'flame',
      })
    }
    streakRef.current = { today: engine.today, extended }
  }, [engine])

  return null
}
