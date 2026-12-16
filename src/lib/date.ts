/**
 * Datas do app são guardadas como "chaves" locais no formato `yyyy-MM-dd`.
 * Elas se comparam como texto (ordem cronológica) e não sofrem com fuso/horário de verão.
 */
export type DateKey = string

const DAY_MS = 86_400_000
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parts(key: DateKey): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number)
  return [y, m, d]
}

/** Converte a chave para um `Date` local (meia-noite). */
export function parseKey(key: DateKey): Date {
  const [y, m, d] = parts(key)
  return new Date(y, m - 1, d)
}

function utc(key: DateKey): number {
  const [y, m, d] = parts(key)
  return Date.UTC(y, m - 1, d)
}

function fromUtc(ms: number): DateKey {
  const date = new Date(ms)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function isValidKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !KEY_RE.test(value)) return false
  return fromUtc(utc(value)) === value
}

export function todayKey(now: Date = new Date()): DateKey {
  return toKey(now)
}

export function addDays(key: DateKey, amount: number): DateKey {
  return fromUtc(utc(key) + amount * DAY_MS)
}

/** Diferença em dias de calendário: `a - b`. */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((utc(a) - utc(b)) / DAY_MS)
}

/** Dia da semana (0 = domingo … 6 = sábado). */
export function weekdayOf(key: DateKey): number {
  return new Date(utc(key)).getUTCDay()
}

export function startOfWeek(key: DateKey, weekStartsOn: 0 | 1): DateKey {
  const offset = (weekdayOf(key) - weekStartsOn + 7) % 7
  return addDays(key, -offset)
}

export function weekDates(start: DateKey): DateKey[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Todas as chaves de `from` até `to` (inclusive). */
export function eachDay(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = []
  if (from > to) return out
  const end = utc(to)
  for (let ms = utc(from); ms <= end; ms += DAY_MS) out.push(fromUtc(ms))
  return out
}

export function minKey(a: DateKey, b: DateKey): DateKey {
  return a < b ? a : b
}

export function maxKey(a: DateKey, b: DateKey): DateKey {
  return a > b ? a : b
}

/** Ordem dos dias da semana conforme o início escolhido. */
export function orderedWeekdays(weekStartsOn: 0 | 1): number[] {
  return Array.from({ length: 7 }, (_, i) => (i + weekStartsOn) % 7)
}

export function msUntilNextDay(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}
