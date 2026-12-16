/** Gera ~8 semanas de histórico realista para explorar o app (Ajustes → Dados). */
import { addDays, eachDay, weekdayOf, type DateKey } from '@/lib/date'
import { seededRandom, uid } from '@/lib/utils'
import { GOAL_TEMPLATES, initialData } from './defaults'
import { createGoal, ruleAt } from './goals'
import type { AppData, DayLogs, Mood, Priority, Task } from './types'

const NOTES = [
  'Treino pesado hoje, mas valeu a pena.',
  'Dia corrido no trabalho, consegui o básico.',
  'Acordei cedo e rendeu muito!',
  'Pouca energia, foco em descansar.',
  'Li um capítulo excelente antes de dormir.',
  'Semana começando com tudo.',
]

const TASK_TITLES = [
  'Pagar conta de luz', 'Marcar consulta no dentista', 'Responder e-mails pendentes', 'Comprar frutas',
  'Organizar a mesa de trabalho', 'Revisar orçamento do mês', 'Ligar para a família', 'Atualizar currículo',
  'Agendar revisão do carro', 'Fazer backup das fotos', 'Separar roupas para doação', 'Estudar para a prova',
  'Planejar refeições da semana', 'Renovar documento', 'Enviar relatório', 'Ler artigo salvo',
]

export function buildDemoData(today: DateKey, name: string): AppData {
  const rand = seededRandom(20261215)
  const start = addDays(today, -55)
  const data = initialData()
  data.settings.name = name.trim().slice(0, 40)
  data.onboarded = true

  const picks = ['water', 'read', 'meditate', 'morning', 'strength', 'gym', 'study']
  data.goals = picks.map((key, i) => {
    const template = GOAL_TEMPLATES.find((t) => t.key === key)!
    return createGoal(template.input, start, i)
  })

  const total = 56
  eachDay(start, today).forEach((date, index) => {
    const isToday = date === today
    const skill = 0.5 + 0.38 * (index / total) // a constância melhora com o tempo
    const dayLogs: DayLogs = {}
    for (const goal of data.goals) {
      const rule = ruleAt(goal, date)
      const r = rand()
      if (rule.period === 'day') {
        if (!rule.days.includes(weekdayOf(date))) continue
        if (isToday && r > 0.45) continue // deixa coisas para o usuário fazer hoje
        let value = 0
        if (r < skill) value = rule.target
        else if (r < skill + 0.15) value = Math.max(1, Math.floor(rule.target * (0.3 + rand() * 0.5)))
        if (value > 0 && rule.metric !== 'check' && rule.metric !== 'checklist' && rand() < 0.12) {
          value = Math.round(rule.target * 1.6)
        }
        if (rule.metric === 'checklist') {
          const count = Math.min(goal.checklist.length, value)
          if (count > 0) dayLogs[goal.id] = { value: count, checked: goal.checklist.slice(0, count).map((c) => c.id), at: Date.now() }
        } else if (value > 0) {
          dayLogs[goal.id] = { value, at: Date.now() }
        }
      } else {
        if (isToday) continue
        // semanas recentes batem o alvo; as primeiras ficam abaixo (a curva de evolução aparece nos resumos)
        if (rule.metric === 'check' && r < skill * 0.72) dayLogs[goal.id] = { value: 1, at: Date.now() }
        if (rule.metric === 'time' && r < skill) dayLogs[goal.id] = { value: 60 + Math.round(rand() * 6) * 15, at: Date.now() }
      }
    }
    if (Object.keys(dayLogs).length) data.logs[date] = dayLogs

    if (rand() < 0.6) {
      const mood = Math.min(5, Math.max(2, Math.round(2.5 + skill * 2 + (rand() - 0.5) * 1.6))) as Mood
      data.days[date] = { mood }
      if (rand() < 0.3) data.days[date].note = NOTES[Math.floor(rand() * NOTES.length)]
    }
  })

  // Um dia de folga no meio do caminho.
  const restDay = addDays(today, -24)
  data.days[restDay] = { ...data.days[restDay], rest: true }

  const tasks: Task[] = TASK_TITLES.map((title, i) => {
    const created = addDays(start, Math.floor((i / TASK_TITLES.length) * 52))
    const done = i < 11
    const doneOn = done ? addDays(created, Math.floor(rand() * 3)) : null
    return {
      id: uid(),
      title,
      notes: '',
      due: done ? created : i === 11 ? addDays(today, -1) : i < 14 ? today : addDays(today, i - 12),
      priority: (Math.floor(rand() * 4) as Priority),
      areaId: null,
      done,
      doneOn: doneOn && doneOn > today ? today : doneOn,
      createdAt: Date.now() - (TASK_TITLES.length - i) * 86_400_000,
    }
  })
  data.tasks = tasks

  const reward = data.rewards[0]
  data.purchases = [
    { id: uid(), kind: 'reward', rewardId: reward.id, title: reward.title, icon: reward.icon, cost: reward.cost, date: addDays(today, -9), at: Date.now() - 9 * 86_400_000 },
  ]
  return data
}
