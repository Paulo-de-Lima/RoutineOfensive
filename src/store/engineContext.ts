import { createContext, useContext } from 'react'
import type { Engine } from '@/domain/engine'

export const EngineContext = createContext<Engine | null>(null)

/** Estatísticas derivadas (XP, nível, ofensiva…), calculadas uma vez por mudança de dados. */
export function useEngine(): Engine {
  const engine = useContext(EngineContext)
  if (!engine) throw new Error('useEngine precisa estar dentro de <EngineProvider>')
  return engine
}
