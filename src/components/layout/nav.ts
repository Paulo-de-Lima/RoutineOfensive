import { ChartColumn, ListTodo, Map, Sun, Target, Trophy, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  /** Rótulo curto da barra inferior do celular. */
  short?: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Hoje', icon: Sun, end: true },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/tarefas', label: 'Tarefas', icon: ListTodo },
  { to: '/jornada', label: 'Jornada', icon: Map },
  { to: '/resumos', label: 'Resumos', icon: ChartColumn },
  { to: '/conquistas', label: 'Conquistas', short: 'Prêmios', icon: Trophy },
]

export const PAGE_TITLES: Record<string, string> = {
  '/': 'Hoje',
  '/metas': 'Metas',
  '/tarefas': 'Tarefas',
  '/jornada': 'Jornada',
  '/resumos': 'Resumos',
  '/conquistas': 'Conquistas',
  '/ajustes': 'Ajustes',
}

/** Posição da rota no menu (para a direção da transição e o indicador). */
export function navIndex(pathname: string): number {
  const base = '/' + (pathname.split('/')[1] ?? '')
  const i = NAV_ITEMS.findIndex((item) => (item.end ? pathname === item.to : base === item.to))
  return i === -1 ? NAV_ITEMS.length : i
}
