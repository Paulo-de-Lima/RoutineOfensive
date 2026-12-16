import { CalendarDays, Check, Flag } from 'lucide-react'
import { colorVar } from '@/domain/goals'
import type { Area, Priority, Task } from '@/domain/types'
import { diffDays, type DateKey } from '@/lib/date'
import { relativeDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useToggleTask } from '@/hooks/useLogAction'
import { useUi } from '@/store/uiStore'

export const PRIORITY_LABEL: Record<Priority, string> = { 0: 'Sem prioridade', 1: 'Baixa', 2: 'Média', 3: 'Alta' }
export const PRIORITY_COLOR: Record<Priority, string> = {
  0: 'var(--fg-subtle)',
  1: 'var(--cat-blue)',
  2: 'var(--cat-yellow)',
  3: 'var(--danger)',
}

export function TaskRow({ task, today, area, compact = false }: { task: Task; today: DateKey; area?: Area; compact?: boolean }) {
  const toggle = useToggleTask()
  const openEditor = useUi((s) => s.openTaskEditor)
  const overdue = !task.done && task.due !== null && task.due < today
  const dueLabel = task.due ? relativeDay(task.due, today) : null
  const daysLate = task.due ? diffDays(today, task.due) : 0

  return (
    <li className={cn('group flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-2', compact && 'py-1.5')}>
      <button
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Reabrir tarefa ${task.title}` : `Concluir tarefa ${task.title}`}
        onClick={(e) => toggle(task.id, e.currentTarget)}
        className={cn(
          'mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full border-2 transition-colors',
          task.done ? 'animate-pop border-transparent bg-success text-white' : 'hover:border-[var(--success)]',
        )}
        style={task.done ? undefined : { borderColor: task.priority > 0 ? PRIORITY_COLOR[task.priority] : 'var(--border-strong)' }}
      >
        {task.done ? <Check className="size-3" strokeWidth={4} aria-hidden /> : null}
      </button>
      <button onClick={() => openEditor(task.id)} className="min-w-0 flex-1 text-left">
        <span className={cn('block text-sm font-medium leading-snug', task.done && 'text-muted line-through')}>{task.title}</span>
        {(dueLabel || task.priority > 0 || area || task.notes) && !compact ? (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {dueLabel ? (
              <span className={cn('inline-flex items-center gap-1', overdue && 'font-semibold text-danger-text')}>
                <CalendarDays className="size-3.5" aria-hidden />
                {overdue ? `${dueLabel} · ${daysLate} ${daysLate === 1 ? 'dia' : 'dias'} de atraso` : dueLabel}
              </span>
            ) : null}
            {task.priority > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Flag className="size-3.5" style={{ color: PRIORITY_COLOR[task.priority] }} aria-hidden />
                {PRIORITY_LABEL[task.priority]}
              </span>
            ) : null}
            {area ? (
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full" style={{ backgroundColor: colorVar(area.color) }} aria-hidden />
                {area.name}
              </span>
            ) : null}
          </span>
        ) : compact && overdue ? (
          <span className="mt-0.5 block text-xs font-semibold text-danger-text">Atrasada · {dueLabel}</span>
        ) : null}
      </button>
    </li>
  )
}
