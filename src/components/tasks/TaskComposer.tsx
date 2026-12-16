import { CalendarDays, CircleDashed, Flag, Plus } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useState, type FormEvent } from 'react'
import type { Priority } from '@/domain/types'
import { addDays, type DateKey } from '@/lib/date'
import { relativeDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { sfx } from '@/lib/feedback'
import { useAppStore } from '@/store/appStore'
import { useToday } from '@/store/fxStore'
import { PRIORITY_COLOR, PRIORITY_LABEL } from './TaskRow'

const menuContent = 'z-50 min-w-44 origin-(--radix-dropdown-menu-content-transform-origin) animate-pop-in rounded-xl border border-border bg-surface p-1 shadow-pop outline-none'
const menuItem =
  'flex h-9 cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium outline-none data-[highlighted]:bg-surface-2'

/** Campo de criação rápida de tarefa: digite e pressione Enter. */
export function TaskComposer({ defaultDue, autoFocus = false, className }: { defaultDue: 'today' | 'none'; autoFocus?: boolean; className?: string }) {
  const today = useToday()
  const addTask = useAppStore((s) => s.addTask)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState<DateKey | null>(defaultDue === 'today' ? today : null)
  const [priority, setPriority] = useState<Priority>(0)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) return
    addTask({ title: clean, due, priority })
    sfx.tick()
    setTitle('')
    setPriority(0)
  }

  return (
    // @container: o que aparece depende da largura do próprio campo (card estreito ou página inteira)
    <form onSubmit={submit} className={cn('@container flex items-center gap-1 rounded-xl border border-border-strong bg-surface p-1 pl-3 focus-within:border-[color-mix(in_oklab,var(--brand)_70%,transparent)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_20%,transparent)]', className)}>
      <CircleDashed className="size-4 shrink-0 text-subtle" aria-hidden />
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Adicionar tarefa…"
        aria-label="Nova tarefa"
        maxLength={120}
        autoFocus={autoFocus}
        className="h-9 min-w-0 flex-1 bg-transparent pl-1 outline-none placeholder:text-subtle"
      />
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={cn('inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-muted hover:bg-surface-2', due && 'text-fg')}
            aria-label={`Prazo: ${due ? relativeDay(due, today) : 'sem data'}`}
          >
            <CalendarDays className="size-4" aria-hidden />
            <span className="hidden @sm:inline">{due ? relativeDay(due, today) : 'Sem data'}</span>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} className={menuContent}>
            <DropdownMenu.Item className={menuItem} onSelect={() => setDue(today)}>Hoje</DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setDue(addDays(today, 1))}>Amanhã</DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setDue(addDays(today, 7))}>Daqui a uma semana</DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setDue(null)}>Sem data</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button type="button" className="grid size-8 place-items-center rounded-lg hover:bg-surface-2" aria-label={`Prioridade: ${PRIORITY_LABEL[priority]}`}>
            <Flag className="size-4" style={{ color: PRIORITY_COLOR[priority] }} aria-hidden />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} className={menuContent}>
            {([3, 2, 1, 0] as Priority[]).map((p) => (
              <DropdownMenu.Item key={p} className={menuItem} onSelect={() => setPriority(p)}>
                <Flag className="size-4" style={{ color: PRIORITY_COLOR[p] }} aria-hidden />
                {PRIORITY_LABEL[p]}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <button
        type="submit"
        disabled={!title.trim()}
        aria-label="Adicionar tarefa"
        className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-primary px-2 text-[13px] font-bold text-primary-fg transition-opacity disabled:opacity-30 @md:px-3"
      >
        <Plus className="size-4 @md:hidden" aria-hidden />
        <span className="hidden @md:inline">Adicionar</span>
      </button>
    </form>
  )
}
