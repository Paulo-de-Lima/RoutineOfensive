import { ListTodo, PartyPopper } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Task } from '@/domain/types'
import { addDays, diffDays } from '@/lib/date'
import { formatDateMedium, relativeDay } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useToday } from '@/store/fxStore'
import { TaskComposer } from '@/components/tasks/TaskComposer'
import { TaskRow } from '@/components/tasks/TaskRow'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/controls'
import { EmptyState } from '@/components/ui/progress'

interface Group {
  key: string
  title: string
  tone?: 'danger'
  tasks: Task[]
}

export default function TasksPage() {
  const tasks = useAppStore((s) => s.tasks)
  const areas = useAppStore((s) => s.areas)
  const today = useToday()
  const [tab, setTab] = useState<'open' | 'done'>('open')
  const [doneLimit, setDoneLimit] = useState(40)

  const open = useMemo(() => tasks.filter((t) => !t.done), [tasks])
  const done = useMemo(
    () => tasks.filter((t) => t.done).sort((a, b) => (b.doneOn ?? '').localeCompare(a.doneOn ?? '') || b.createdAt - a.createdAt),
    [tasks],
  )
  const doneToday = done.filter((t) => t.doneOn === today).length

  const openGroups = useMemo<Group[]>(() => {
    const byPriority = (a: Task, b: Task) => b.priority - a.priority || (a.due ?? '').localeCompare(b.due ?? '') || a.createdAt - b.createdAt
    const tomorrow = addDays(today, 1)
    const week = addDays(today, 7)
    const groups: Group[] = [
      { key: 'late', title: 'Atrasadas', tone: 'danger', tasks: open.filter((t) => t.due && t.due < today) },
      { key: 'today', title: 'Hoje', tasks: open.filter((t) => t.due === today) },
      { key: 'tomorrow', title: 'Amanhã', tasks: open.filter((t) => t.due === tomorrow) },
      { key: 'week', title: 'Próximos 7 dias', tasks: open.filter((t) => t.due && t.due > tomorrow && t.due <= week) },
      { key: 'later', title: 'Mais adiante', tasks: open.filter((t) => t.due && t.due > week) },
      { key: 'none', title: 'Sem data', tasks: open.filter((t) => !t.due) },
    ]
    return groups.filter((g) => g.tasks.length).map((g) => ({ ...g, tasks: [...g.tasks].sort(byPriority) }))
  }, [open, today])

  const doneGroups = useMemo<Group[]>(() => {
    const map = new Map<string, Task[]>()
    for (const t of done.slice(0, doneLimit)) {
      const key = t.doneOn ?? today
      map.set(key, [...(map.get(key) ?? []), t])
    }
    return [...map.entries()].map(([date, list]) => ({
      key: date,
      title: diffDays(today, date) <= 1 ? relativeDay(date, today) : formatDateMedium(date),
      tasks: list,
    }))
  }, [done, doneLimit, today])

  const groups = tab === 'open' ? openGroups : doneGroups

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Tarefas</h1>
          <p className="mt-0.5 text-sm text-muted">
            {open.length} pendentes · {doneToday} {doneToday === 1 ? 'concluída' : 'concluídas'} hoje
          </p>
        </div>
        <Segmented
          ariaLabel="Mostrar"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'open', label: `Pendentes${open.length ? ` (${open.length})` : ''}` },
            { value: 'done', label: 'Concluídas' },
          ]}
        />
      </header>

      <TaskComposer defaultDue="none" />

      {groups.length ? (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`group-${g.key}`}>
              <h2 id={`group-${g.key}`} className={g.tone === 'danger' ? 'mb-1.5 text-[13px] font-bold text-danger-text' : 'mb-1.5 text-[13px] font-bold text-muted'}>
                {g.title} <span className="font-semibold">· {g.tasks.length}</span>
              </h2>
              <ul className="card px-2 py-1.5">
                {g.tasks.map((t) => (
                  <TaskRow key={t.id} task={t} today={today} area={areas.find((a) => a.id === t.areaId)} />
                ))}
              </ul>
            </section>
          ))}
          {tab === 'done' && done.length > doneLimit ? (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => setDoneLimit((n) => n + 40)}>
                Mostrar mais
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="card">
          {tab === 'open' ? (
            <EmptyState
              icon={tasks.length ? <PartyPopper /> : <ListTodo />}
              title={tasks.length ? 'Tudo em dia!' : 'Nenhuma tarefa ainda'}
              description={
                tasks.length
                  ? 'Você zerou suas pendências. Aproveite ou adicione o próximo passo.'
                  : 'Anote compromissos e coisas pontuais. Cada tarefa concluída rende XP conforme a prioridade.'
              }
            />
          ) : (
            <EmptyState icon={<ListTodo />} title="Nada concluído ainda" description="As tarefas que você concluir aparecem aqui." />
          )}
        </div>
      )}
    </div>
  )
}
