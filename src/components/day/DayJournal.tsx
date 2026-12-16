import { BedDouble } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Mood } from '@/domain/types'
import type { DateKey } from '@/lib/date'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { Switch } from '@/components/ui/controls'

export const MOODS: { value: Mood; emoji: string; label: string }[] = [
  { value: 1, emoji: '😞', label: 'Péssimo' },
  { value: 2, emoji: '😕', label: 'Ruim' },
  { value: 3, emoji: '😐', label: 'Ok' },
  { value: 4, emoji: '🙂', label: 'Bom' },
  { value: 5, emoji: '😄', label: 'Ótimo' },
]

export function moodEmoji(value: number): string {
  return MOODS[Math.min(4, Math.max(0, Math.round(value) - 1))].emoji
}

/** Humor, anotação e "dia de folga" de uma data. */
export function DayJournal({ date }: { date: DateKey }) {
  // Remonta ao trocar de dia: o rascunho da anotação recomeça do valor salvo.
  return <DayJournalForm key={date} date={date} />
}

function DayJournalForm({ date }: { date: DateKey }) {
  const entry = useAppStore((s) => s.days[date])
  const setMood = useAppStore((s) => s.setMood)
  const setNote = useAppStore((s) => s.setNote)
  const setRest = useAppStore((s) => s.setRest)
  const [note, setLocalNote] = useState(entry?.note ?? '')
  const [saved, setSaved] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<string | null>(null)

  const onNote = (value: string) => {
    setLocalNote(value)
    setSaved(false)
    pending.current = value
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setNote(date, value)
      pending.current = null
      setSaved(true)
    }, 500)
  }

  // Ao sair (trocar de dia ou de página), salva o que ainda não foi salvo.
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (pending.current !== null) useAppStore.getState().setNote(date, pending.current)
    },
    [date],
  )

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[13px] font-semibold" id={`mood-${date}`}>
          Como foi o dia?
        </p>
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-labelledby={`mood-${date}`}>
          {MOODS.map((m) => {
            const on = entry?.mood === m.value
            return (
              <button
                key={m.value}
                role="radio"
                aria-checked={on}
                aria-label={m.label}
                onClick={() => setMood(date, on ? undefined : m.value)}
                className={cn(
                  'flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-transparent text-2xl transition-[background-color,transform] hover:bg-surface-2 active:scale-95',
                  on && 'border-border-strong bg-surface-2',
                  entry?.mood && !on && 'opacity-45 grayscale-[60%]',
                )}
              >
                <span aria-hidden>{m.emoji}</span>
                <span className="text-[10px] font-semibold text-muted">{m.label}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <label htmlFor={`note-${date}`} className="text-[13px] font-semibold">
            Anotações
          </label>
          <span className="text-[11px] text-subtle" aria-live="polite">
            {saved ? 'Salvo' : ''}
          </span>
        </div>
        <textarea
          id={`note-${date}`}
          rows={3}
          value={note}
          onChange={(e) => onNote(e.target.value)}
          onBlur={() => {
            clearTimeout(timer.current)
            setNote(date, note)
          }}
          placeholder="O que deu certo? O que aprendeu hoje?"
          className="field"
        />
      </div>
      <label className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3">
        <span className="flex items-start gap-2.5">
          <BedDouble className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
          <span>
            <span className="block text-[13px] font-semibold">Dia de folga</span>
            <span className="block text-xs text-muted">Nada é obrigatório e a ofensiva fica protegida.</span>
          </span>
        </span>
        <Switch checked={!!entry?.rest} onCheckedChange={(v) => setRest(date, v)} aria-label="Dia de folga" />
      </label>
    </div>
  )
}
