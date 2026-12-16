import { ChartColumn, ListTodo, Sun, Target, Trophy, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Hoje', icon: Sun, end: true },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/tarefas', label: 'Tarefas', icon: ListTodo },
  { to: '/resumos', label: 'Resumos', icon: ChartColumn },
  { to: '/conquistas', label: 'Conquistas', icon: Trophy },
]

export const PAGE_TITLES: Record<string, string> = {
  '/': 'Hoje',
  '/metas': 'Metas',
  '/tarefas': 'Tarefas',
  '/resumos': 'Resumos',
  '/conquistas': 'Conquistas',
  '/ajustes': 'Ajustes',
}
