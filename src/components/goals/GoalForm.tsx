import { CircleCheck, Clock3, Hash, ListChecks, Plus, Trash2 } from 'lucide-react'
import { Popover, RadioGroup } from 'radix-ui'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EMOJI_CHOICES, GOAL_TEMPLATES } from '@/domain/defaults'
import {
  ALL_DAYS,
  COLOR_KEYS,
  COLOR_LABEL,
  colorVar,
  currentRule,
  describeRule,
  goalToInput,
  normalizeInput,
  validateInput,
  WEEKDAYS_ONLY,
  WEEKEND_ONLY,
} from '@/domain/goals'
import type { Difficulty, GoalInput, GoalMetric, GoalPeriod } from '@/domain/types'
import { DIFFICULTY_LABEL, DIFFICULTY_XP, goalBaseXp, WEEKLY_MULTIPLIER } from '@/domain/xp'
import { todayKey } from '@/lib/date'
import { sfx } from '@/lib/feedback'
import { WEEKDAYS_LETTER, WEEKDAYS_SHORT } from '@/lib/format'
import { cn, firstGrapheme, uid } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useFx } from '@/store/fxStore'
import { useUi } from '@/store/uiStore'
import { Button } from '@/components/ui/Button'
import { FieldHint, Input, Label, Segmented, Textarea } from '@/components/ui/controls'
import { Modal } from '@/components/ui/Modal'

const EMPTY: GoalInput = {
  title: '',
  icon: '🎯',
  color: 'blue',
  areaId: null,
  metric: 'check',
  period: 'day',
  target: 1,
  days: [...ALL_DAYS],
  difficulty: 2,
  unit: '',
  step: 1,
  checklist: [],
  why: '',
}

function defaultTarget(metric: GoalMetric, period: GoalPeriod, checklistLen: number): number {
  if (metric === 'check') return period === 'week' ? 3 : 1
  if (metric === 'count') return period === 'week' ? 30 : 10
  if (metric === 'time') return period === 'week' ? 300 : 30
  return Math.max(1, checklistLen)
}

const METRICS: { value: GoalMetric; label: string; hint: string; icon: ReactNode }[] = [
  { value: 'check', label: 'Sim ou não', hint: 'Fez ou não fez', icon: <CircleCheck /> },
  { value: 'count', label: 'Quantidade', hint: 'Copos, páginas, km…', icon: <Hash /> },
  { value: 'time', label: 'Tempo', hint: 'Minutos ou horas', icon: <Clock3 /> },
  { value: 'checklist', label: 'Checklist', hint: 'Lista de etapas', icon: <ListChecks /> },
]

const UNIT_SUGGESTIONS = ['vezes', 'copos', 'páginas', 'km', 'exercícios', 'repetições', 'séries', 'reais']

export function GoalFormDialog() {
  const form = useUi((s) => s.goalForm)
  const close = useUi((s) => s.closeGoalForm)
  const goal = useAppStore((s) => (form.goalId ? s.goals.find((g) => g.id === form.goalId) : undefined))
  const editing = !!goal
  return (
    <Modal
      open={form.open}
      onOpenChange={(o) => !o && close()}
      size="lg"
      title={editing ? 'Editar meta' : 'Nova meta'}
      description={editing ? 'Ajuste como quiser — o histórico é preservado.' : 'Defina do seu jeito: o que medir, quanto e quando.'}
    >
      {form.open ? <GoalFormBody key={`${form.goalId ?? 'new'}-${form.preset?.title ?? ''}`} /> : null}
    </Modal>
  )
}

function GoalFormBody() {
  const form = useUi((s) => s.goalForm)
  const close = useUi((s) => s.closeGoalForm)
  const goal = useAppStore((s) => (form.goalId ? s.goals.find((g) => g.id === form.goalId) : undefined))
  const areas = useAppStore((s) => s.areas)
  const weekStartsOn = useAppStore((s) => s.settings.weekStartsOn)
  const addGoal = useAppStore((s) => s.addGoal)
  const updateGoal = useAppStore((s) => s.updateGoal)
  const toast = useFx((s) => s.toast)

  const initial = useMemo<GoalInput>(() => {
    if (goal) return goalToInput(goal)
    if (form.preset) return { ...EMPTY, ...form.preset, checklist: form.preset.checklist.map((i) => ({ ...i })) }
    return { ...EMPTY }
  }, [goal, form.preset])

  const [values, setValues] = useState<GoalInput>(initial)
  const [error, setError] = useState<string | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (window.matchMedia('(min-width: 640px)').matches && !goal) titleRef.current?.focus()
  }, [goal])

  const set = <K extends keyof GoalInput>(key: K, value: GoalInput[K]) => setValues((v) => ({ ...v, [key]: value }))

  const setMetric = (metric: GoalMetric) =>
    setValues((v) => {
      const period: GoalPeriod = metric === 'checklist' ? 'day' : v.period
      const restore = goal && currentRule(goal).metric === metric && currentRule(goal).period === period
      return {
        ...v,
        metric,
        period,
        target: restore ? currentRule(goal).target : defaultTarget(metric, period, v.checklist.length),
        checklist: metric === 'checklist' && v.checklist.length === 0 ? [{ id: `new-${uid()}`, label: '' }] : v.checklist,
      }
    })

  const setPeriod = (period: GoalPeriod) =>
    setValues((v) => ({
      ...v,
      period,
      target: v.metric === 'check' ? defaultTarget('check', period, 0) : v.target,
      days: period === 'day' && v.days.length === 0 ? [...ALL_DAYS] : v.days,
    }))

  const applyTemplate = (input: GoalInput) => {
    setValues({ ...input, checklist: input.checklist.map((i) => ({ ...i, id: `new-${uid()}` })), areaId: areas.some((a) => a.id === input.areaId) ? input.areaId : null })
    setError(null)
  }

  const preview = useMemo(() => {
    const clean = normalizeInput(values)
    const rule = { from: '', metric: clean.metric, period: clean.period, target: clean.target, days: clean.days, difficulty: clean.difficulty }
    return { text: describeRule({ unit: clean.unit, checklist: clean.checklist }, rule), xp: goalBaseXp(rule) }
  }, [values])

  const ruleChanged = useMemo(() => {
    if (!goal) return false
    const r = currentRule(goal)
    const c = normalizeInput(values)
    return r.metric !== c.metric || r.period !== c.period || r.target !== c.target || r.difficulty !== c.difficulty || r.days.join() !== c.days.join()
  }, [goal, values])

  const save = () => {
    const problem = validateInput(values)
    if (problem) {
      setError(problem)
      return
    }
    if (goal) {
      updateGoal(goal.id, values)
      toast({ title: 'Meta atualizada', description: values.title.trim(), icon: values.icon, tone: 'success' })
    } else {
      addGoal(values)
      sfx.complete()
      toast({ title: 'Meta criada!', description: `${values.title.trim()} — vale ${preview.xp} XP. Bora!`, icon: values.icon, tone: 'success' })
    }
    close()
  }

  const isWeekly = values.period === 'week'
  const showChecklistLimit = values.metric === 'checklist'

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="space-y-6"
      noValidate
    >
      {!goal ? (
        <section aria-label="Modelos prontos">
          <p className="mb-2 text-[13px] font-semibold text-muted">Comece com um modelo (opcional)</p>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6">
            {GOAL_TEMPLATES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => applyTemplate(t.input)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-left transition-colors hover:bg-surface-2',
                  values.title === t.input.title && 'border-[color-mix(in_oklab,var(--brand)_55%,transparent)] bg-surface-2',
                )}
              >
                <span className="text-lg" aria-hidden>
                  {t.input.icon}
                </span>
                <span>
                  <span className="block text-[13px] font-semibold leading-tight">{t.input.title}</span>
                  <span className="block text-[11px] text-muted">{t.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Identidade */}
      <section className="space-y-4">
        <div className="flex items-end gap-3">
          <div>
            <Label htmlFor="goal-icon">Ícone</Label>
            <EmojiPicker value={values.icon} color={values.color} onChange={(icon) => set('icon', icon)} />
          </div>
          <div className="min-w-0 flex-1">
            <Label htmlFor="goal-title">Nome da meta</Label>
            <Input
              id="goal-title"
              ref={titleRef}
              value={values.title}
              maxLength={60}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Ex.: Ir à academia"
              autoComplete="off"
            />
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold" id="goal-color-label">
            Cor
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="goal-color-label">
            {COLOR_KEYS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={values.color === c}
                aria-label={COLOR_LABEL[c]}
                onClick={() => set('color', c)}
                className={cn(
                  'size-8 rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110',
                  values.color === c && 'ring-2 ring-[var(--fg)]',
                )}
                style={{ backgroundColor: colorVar(c) }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Medida */}
      <section>
        <span className="mb-2 block text-[13px] font-semibold" id="metric-label">
          Como você quer medir?
        </span>
        <RadioGroup.Root
          value={values.metric}
          onValueChange={(v) => setMetric(v as GoalMetric)}
          aria-labelledby="metric-label"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {METRICS.map((m) => (
            <RadioGroup.Item
              key={m.value}
              value={m.value}
              className={cn(
                'flex flex-col items-start gap-1.5 rounded-xl border border-border bg-surface p-3 text-left transition-colors hover:bg-surface-2',
                'data-[state=checked]:border-[color-mix(in_oklab,var(--brand)_60%,transparent)] data-[state=checked]:bg-[color-mix(in_oklab,var(--brand)_7%,var(--surface))]',
                '[&_svg]:size-5',
              )}
            >
              <span className={cn('text-muted', values.metric === m.value && 'text-brand')}>{m.icon}</span>
              <span className="text-sm font-semibold leading-tight">{m.label}</span>
              <span className="text-xs leading-tight text-muted">{m.hint}</span>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </section>

      {/* Frequência */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold">Frequência</span>
          <Segmented
            ariaLabel="Frequência"
            value={values.period}
            onChange={setPeriod}
            options={[
              { value: 'day', label: 'Diária' },
              { value: 'week', label: 'Semanal', disabled: values.metric === 'checklist' },
            ]}
          />
        </div>
        {isWeekly ? (
          <p className="rounded-xl bg-surface-2 p-3 text-[13px] text-muted">
            O progresso é somado ao longo da semana ({weekStartsOn === 1 ? 'segunda a domingo' : 'domingo a sábado'}). Registre em
            qualquer dia — ideal para “academia 4× por semana” ou “10h de estudo”.
          </p>
        ) : (
          <WeekdayPicker value={values.days} onChange={(days) => set('days', days)} weekStartsOn={weekStartsOn} />
        )}
      </section>

      {/* Alvo */}
      <section className="space-y-3">
        <span className="block text-[13px] font-semibold">Alvo</span>
        {values.metric === 'check' && !isWeekly ? (
          <p className="text-[13px] text-muted">Basta marcar como feito em cada dia agendado.</p>
        ) : null}

        {values.metric === 'check' && isWeekly ? (
          <NumberField label="Vezes por semana" value={values.target} min={1} max={7} onChange={(n) => set('target', n)} suffix="vezes" />
        ) : null}

        {values.metric === 'count' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label={isWeekly ? 'Quantidade por semana' : 'Quantidade por dia'}
                value={values.target}
                min={1}
                onChange={(n) => set('target', n)}
              />
              <div>
                <Label htmlFor="goal-unit">Unidade</Label>
                <Input id="goal-unit" value={values.unit} maxLength={20} onChange={(e) => set('unit', e.target.value)} placeholder="vezes" list="unit-suggestions" />
                <datalist id="unit-suggestions">
                  {UNIT_SUGGESTIONS.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {UNIT_SUGGESTIONS.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => set('unit', u)}
                  className={cn(
                    'h-7 rounded-full border border-border px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-2',
                    values.unit === u && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
                  )}
                >
                  {u}
                </button>
              ))}
            </div>
            <NumberField label="Incremento do botão +" value={values.step} min={1} onChange={(n) => set('step', n)} hint="Quanto soma a cada toque (ex.: 5 páginas)." small />
          </div>
        ) : null}

        {values.metric === 'time' ? <DurationField value={values.target} onChange={(n) => set('target', n)} weekly={isWeekly} /> : null}

        {values.metric === 'checklist' ? (
          <ChecklistEditor
            items={values.checklist}
            onChange={(checklist) =>
              setValues((v) => {
                const filled = checklist.filter((i) => i.label.trim()).length
                const wasAll = v.target >= v.checklist.filter((i) => i.label.trim()).length
                return { ...v, checklist, target: wasAll ? Math.max(1, filled) : Math.min(v.target, Math.max(1, filled)) }
              })
            }
          />
        ) : null}
        {showChecklistLimit && values.checklist.filter((i) => i.label.trim()).length > 1 ? (
          <NumberField
            label="Concluir com"
            value={values.target}
            min={1}
            max={values.checklist.filter((i) => i.label.trim()).length}
            onChange={(n) => set('target', n)}
            suffix={`de ${values.checklist.filter((i) => i.label.trim()).length} itens`}
            small
          />
        ) : null}
      </section>

      {/* Dificuldade */}
      <section className="space-y-2">
        <span className="block text-[13px] font-semibold">Esforço (define o XP)</span>
        <Segmented<string>
          ariaLabel="Esforço"
          stretch
          value={String(values.difficulty)}
          onChange={(v) => set('difficulty', Number(v) as Difficulty)}
          options={([1, 2, 3] as Difficulty[]).map((d) => ({
            value: String(d),
            label: `${DIFFICULTY_LABEL[d]} · ${DIFFICULTY_XP[d] * (isWeekly ? WEEKLY_MULTIPLIER : 1)} XP`,
          }))}
        />
        <FieldHint>
          {isWeekly ? 'Metas semanais valem 5× mais, pois exigem constância. ' : ''}Progresso parcial rende até metade do XP; superar 150% do
          alvo dá +25%.
        </FieldHint>
      </section>

      {/* Área */}
      {areas.length ? (
        <section>
          <span className="mb-2 block text-[13px] font-semibold" id="area-label">
            Área da vida <span className="font-normal text-muted">(opcional)</span>
          </span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby="area-label">
            {areas.map((a) => {
              const on = values.areaId === a.id
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set('areaId', on ? null : a.id)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-semibold transition-colors hover:bg-surface-2',
                    on && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
                  )}
                >
                  <span aria-hidden>{a.icon}</span>
                  {a.name}
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      <section>
        <Label htmlFor="goal-why">
          Por que essa meta importa? <span className="font-normal text-muted">(opcional)</span>
        </Label>
        <Textarea
          id="goal-why"
          rows={2}
          maxLength={200}
          value={values.why}
          onChange={(e) => set('why', e.target.value)}
          placeholder="Ex.: Quero ter mais energia para brincar com meus filhos."
        />
        <FieldHint>Aparece como lembrete quando você abrir a meta.</FieldHint>
      </section>

      <div className="sticky -bottom-5 -mx-5 border-t border-border bg-surface px-5 pb-1 pt-3 sm:-bottom-5 sm:-mx-6 sm:px-6">
        <div className="mb-3 flex items-center gap-2 text-[13px]">
          <span aria-hidden className="text-base">
            {values.icon}
          </span>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold">{values.title.trim() || 'Sua meta'}</span>
            <span className="text-muted"> — {preview.text}</span>
          </span>
          <span className="shrink-0 font-bold text-xp-text">{preview.xp} XP</span>
        </div>
        {ruleChanged && goal && goal.createdAt < todayKey() ? (
          <p className="mb-2 text-xs text-muted">As mudanças de alvo e frequência valem a partir de hoje. Os dias anteriores continuam com a regra antiga.</p>
        ) : null}
        {error ? (
          <p role="alert" className="mb-2 text-[13px] font-semibold text-danger-text">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pb-2">
          <Button variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit">{goal ? 'Salvar alterações' : 'Criar meta'}</Button>
        </div>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Campos auxiliares                                                   */
/* ------------------------------------------------------------------ */

function EmojiPicker({ value, color, onChange }: { value: string; color: GoalInput['color']; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id="goal-icon"
          type="button"
          className="tint grid size-11 place-items-center rounded-xl text-[22px] transition-transform hover:scale-105"
          style={{ ['--c' as string]: colorVar(color) }}
          aria-label={`Ícone atual ${value}. Trocar ícone`}
        >
          {value}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-[60] w-[19rem] animate-fade-in rounded-2xl border border-border bg-surface p-3 shadow-pop outline-none"
        >
          <div className="grid grid-cols-8 gap-1">
            {EMOJI_CHOICES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => {
                  onChange(e)
                  setOpen(false)
                }}
                className={cn('grid size-8 place-items-center rounded-lg text-lg hover:bg-surface-2', value === e && 'bg-surface-3')}
                aria-label={`Usar ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-1.5 border-t border-border pt-3">
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Ou cole um emoji"
              aria-label="Emoji personalizado"
              className="field h-9 flex-1 px-2.5"
            />
            <button
              type="button"
              className="h-9 rounded-lg bg-primary px-3 text-[13px] font-bold text-primary-fg disabled:opacity-40"
              disabled={!firstGrapheme(custom)}
              onClick={() => {
                const g = firstGrapheme(custom)
                if (g) onChange(g)
                setCustom('')
                setOpen(false)
              }}
            >
              Usar
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function WeekdayPicker({ value, onChange, weekStartsOn }: { value: number[]; onChange: (days: number[]) => void; weekStartsOn: 0 | 1 }) {
  const order = weekStartsOn === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())
  const presets: { label: string; days: number[] }[] = [
    { label: 'Todos os dias', days: ALL_DAYS },
    { label: 'Dias úteis', days: WEEKDAYS_ONLY },
    { label: 'Fim de semana', days: WEEKEND_ONLY },
  ]
  return (
    <div className="space-y-2.5">
      <div className="flex gap-1.5" role="group" aria-label="Dias da semana">
        {order.map((d) => {
          const on = value.includes(d)
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={WEEKDAYS_SHORT[d]}
              onClick={() => toggle(d)}
              className={cn(
                'grid h-10 flex-1 place-items-center rounded-xl border text-sm font-bold transition-colors',
                on ? 'border-transparent bg-primary text-primary-fg' : 'border-border text-muted hover:bg-surface-2',
              )}
            >
              {WEEKDAYS_LETTER[d]}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange([...p.days])}
            className="h-7 rounded-full border border-border px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  suffix,
  hint,
  small,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  suffix?: string
  hint?: string
  small?: boolean
}) {
  const id = useMemo(() => `nf-${uid()}`, [])
  const clampValue = (n: number) => Math.max(min, max !== undefined ? Math.min(max, n) : n)
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-xl border border-border-strong bg-surface">
          <button type="button" onClick={() => onChange(clampValue(value - 1))} className="grid size-10 place-items-center text-lg font-bold text-muted hover:text-fg" aria-label={`Diminuir ${label}`}>
            −
          </button>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            value={Number.isFinite(value) ? value : ''}
            min={min}
            max={max}
            onChange={(e) => onChange(clampValue(Math.round(Number(e.target.value) || 0)))}
            className={cn('h-10 bg-transparent text-center font-bold tabular-nums outline-none', small ? 'w-12' : 'w-16')}
          />
          <button type="button" onClick={() => onChange(clampValue(value + 1))} className="grid size-10 place-items-center text-lg font-bold text-muted hover:text-fg" aria-label={`Aumentar ${label}`}>
            +
          </button>
        </div>
        {suffix ? <span className="text-[13px] text-muted">{suffix}</span> : null}
      </div>
      {hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  )
}

function DurationField({ value, onChange, weekly }: { value: number; onChange: (n: number) => void; weekly: boolean }) {
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  const presets = weekly ? [120, 300, 600, 900] : [10, 30, 60, 120]
  return (
    <div className="space-y-2.5">
      <div className="flex items-end gap-2">
        <div>
          <Label htmlFor="dur-h">Horas</Label>
          <Input id="dur-h" type="number" inputMode="numeric" min={0} value={hours} onChange={(e) => onChange(Math.max(0, Math.round(Number(e.target.value) || 0)) * 60 + minutes)} className="w-20 text-center font-bold" />
        </div>
        <div>
          <Label htmlFor="dur-m">Minutos</Label>
          <Input id="dur-m" type="number" inputMode="numeric" min={0} max={59} value={minutes} onChange={(e) => onChange(hours * 60 + Math.min(59, Math.max(0, Math.round(Number(e.target.value) || 0))))} className="w-20 text-center font-bold" />
        </div>
        <span className="pb-3 text-[13px] text-muted">{weekly ? 'por semana' : 'por dia'}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={cn(
              'h-7 rounded-full border border-border px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-2',
              value === p && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
            )}
          >
            {p < 60 ? `${p} min` : `${p / 60}h`}
          </button>
        ))}
      </div>
    </div>
  )
}

function ChecklistEditor({ items, onChange }: { items: GoalInput['checklist']; onChange: (items: GoalInput['checklist']) => void }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const label = draft.trim()
    if (!label) return
    onChange([...items.filter((i) => i.label.trim()), { id: `new-${uid()}`, label }])
    setDraft('')
  }
  return (
    <div className="space-y-2">
      <ol className="space-y-1.5">
        {items.map((item, index) => (
          <li key={item.id} className="flex items-center gap-2">
            <span className="w-5 text-right text-xs font-bold tabular-nums text-subtle">{index + 1}</span>
            <Input
              value={item.label}
              maxLength={60}
              aria-label={`Item ${index + 1}`}
              placeholder="Descreva a etapa"
              onChange={(e) => onChange(items.map((i) => (i.id === item.id ? { ...i, label: e.target.value } : i)))}
              className="h-10"
            />
            <Button variant="ghost" size="icon" aria-label={`Remover item ${index + 1}`} onClick={() => onChange(items.filter((i) => i.id !== item.id))}>
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-2 pl-7">
        <Input
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          placeholder="Novo item (Enter para adicionar)"
          aria-label="Novo item do checklist"
          className="h-10"
        />
        <Button variant="secondary" size="icon" aria-label="Adicionar item" onClick={add}>
          <Plus className="size-4" />
        </Button>
      </div>
    </div>
  )
}
