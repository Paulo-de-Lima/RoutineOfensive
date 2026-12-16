import { diffDays, parseKey, type DateKey, addDays } from './date'

export const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]
export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const WEEKDAYS = [
  'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado',
]
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const WEEKDAYS_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "terça-feira, 15 de dezembro" */
export function formatDateLong(key: DateKey): string {
  const d = parseKey(key)
  return capitalize(`${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`)
}

/** "15 dez" */
export function formatDateShort(key: DateKey): string {
  const d = parseKey(key)
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`
}

/** "Ter, 15 dez" */
export function formatDateMedium(key: DateKey): string {
  const d = parseKey(key)
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`
}

/** "15 de dezembro de 2026" */
export function formatDateFull(key: DateKey): string {
  const d = parseKey(key)
  return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`
}

/** "14 – 20 dez" ou "29 dez – 4 jan" */
export function formatWeekRange(start: DateKey): string {
  const a = parseKey(start)
  const b = parseKey(addDays(start, 6))
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} ${MONTHS_SHORT[b.getMonth()]}`
  return `${a.getDate()} ${MONTHS_SHORT[a.getMonth()]} – ${b.getDate()} ${MONTHS_SHORT[b.getMonth()]}`
}

/** "Hoje", "Ontem", "Amanhã" ou "Ter, 15 dez". */
export function relativeDay(key: DateKey, today: DateKey): string {
  const diff = diffDays(key, today)
  if (diff === 0) return 'Hoje'
  if (diff === -1) return 'Ontem'
  if (diff === 1) return 'Amanhã'
  return formatDateMedium(key)
}

export function weekdayLong(key: DateKey): string {
  return capitalize(WEEKDAYS[parseKey(key).getDay()])
}

const numberFmt = new Intl.NumberFormat('pt-BR')
const compactFmt = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

export function formatNumber(value: number): string {
  return numberFmt.format(Math.round(value * 10) / 10)
}

export function formatCompact(value: number): string {
  return Math.abs(value) < 10_000 ? formatNumber(value) : compactFmt.format(value)
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

/** 45 → "45 min", 60 → "1h", 95 → "1h 35min". */
export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

/** Cronômetro: 754s → "12:34", 3725s → "1:02:05". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatNumber(count)} ${Math.abs(count) === 1 ? singular : pluralForm}`
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours()
  if (h < 5) return 'Boa noite'
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** Junta uma lista em português: ["a","b","c"] → "a, b e c". */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}
