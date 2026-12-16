import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Priority, Task } from '@/domain/types'
import { TASK_XP } from '@/domain/xp'
import { isValidKey } from '@/lib/date'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useFx } from '@/store/fxStore'
import { useUi } from '@/store/uiStore'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/controls'
import { Modal } from '@/components/ui/Modal'
import { PRIORITY_COLOR, PRIORITY_LABEL } from './TaskRow'
import { AppIcon } from '@/lib/icons'

export function TaskEditorDialog() {
  const taskId = useUi((s) => s.taskEditor)
  const close = useUi((s) => s.closeTaskEditor)
  const task = useAppStore((s) => s.tasks.find((t) => t.id === taskId))
  return (
    <Modal open={!!task} onOpenChange={(o) => !o && close()} title="Editar tarefa">
      {task ? <Editor key={task.id} task={task} onDone={close} /> : null}
    </Modal>
  )
}

function Editor({ task, onDone }: { task: Task; onDone: () => void }) {
  const updateTask = useAppStore((s) => s.updateTask)
  const deleteTask = useAppStore((s) => s.deleteTask)
  const addTask = useAppStore((s) => s.addTask)
  const areas = useAppStore((s) => s.areas)
  const toast = useFx((s) => s.toast)
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes)
  const [due, setDue] = useState(task.due ?? '')
  const [priority, setPriority] = useState<Priority>(task.priority)
  const [areaId, setAreaId] = useState<string | null>(task.areaId)

  const save = () => {
    if (!title.trim()) return
    updateTask(task.id, { title: title.trim(), notes, due: isValidKey(due) ? due : null, priority, areaId })
    onDone()
  }

  const remove = () => {
    deleteTask(task.id)
    onDone()
    toast({
      title: 'Tarefa excluída',
      description: task.title,
      icon: 'trash',
      action: {
        label: 'Desfazer',
        onClick: () =>
          addTask({
            title: task.title,
            notes: task.notes,
            due: task.due,
            priority: task.priority,
            areaId: task.areaId,
            done: task.done,
            doneOn: task.doneOn,
          }),
      },
    })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="task-title">Título</Label>
        <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="task-due">Prazo</Label>
          <Input id="task-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold" id="prio-label">
            Prioridade
          </span>
          <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-labelledby="prio-label">
            {([0, 1, 2, 3] as Priority[]).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={priority === p}
                onClick={() => setPriority(p)}
                className={cn(
                  'flex h-11 flex-col items-center justify-center rounded-xl border border-border text-[11px] font-semibold text-muted transition-colors hover:bg-surface-2',
                  priority === p && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
                )}
              >
                <span className="size-2 rounded-full" style={{ backgroundColor: PRIORITY_COLOR[p] }} aria-hidden />
                {p === 0 ? 'Nenhuma' : PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">Vale {TASK_XP[priority]} XP ao concluir.</p>
        </div>
      </div>
      {areas.length ? (
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold" id="task-area-label">
            Área
          </span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby="task-area-label">
            {areas.map((a) => {
              const on = areaId === a.id
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAreaId(on ? null : a.id)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-semibold transition-colors hover:bg-surface-2',
                    on && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
                  )}
                >
                  <AppIcon name={a.icon} fallback="sparkles" className="size-3.5" />
                  {a.name}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
      <div>
        <Label htmlFor="task-notes">Notas</Label>
        <Textarea id="task-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Detalhes, links, sub-passos…" />
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Button variant="ghost" className="text-danger-text hover:text-danger-text" onClick={remove}>
          <Trash2 className="size-4" aria-hidden /> Excluir
        </Button>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={onDone}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!title.trim()}>
            Salvar
          </Button>
        </div>
      </div>
    </form>
  )
}
