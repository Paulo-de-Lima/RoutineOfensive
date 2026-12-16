import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { HeatCell } from '@/domain/summary'
import { addDays, diffDays, parseKey, startOfWeek, weekDates, type DateKey } from '@/lib/date'
import { formatDateMedium, MONTHS_SHORT, WEEKDAYS_SHORT } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useElementWidth } from './ChartCard'

const LEVEL_MIX = [0, 30, 55, 78, 100]
const LEFT = 30
const TOP = 18
/** célula "confortável" para decidir quantas semanas cabem; pode crescer até MAX_CELL */
const TARGET_CELL = 13
const MAX_CELL = 18

export function heatFill(level: number, color: string): string {
  if (level <= 0) return 'color-mix(in oklab, var(--fg) 7%, transparent)'
  return `color-mix(in oklab, ${color} ${LEVEL_MIX[level]}%, var(--surface))`
}
/** dias antes do início: só marcam o lugar (mais apagados que "nada feito") */
const BEFORE_FILL = 'color-mix(in oklab, var(--fg) 3%, transparent)'

/**
 * Mapa de calor de dias (colunas = semanas). Escala sequencial de UMA cor,
 * do claro (pouco) ao intenso (dia completo).
 *
 * Ocupa a largura disponível: mostra as semanas que cabem (dias anteriores ao
 * início aparecem como marcadores apagados). Histórico mais longo que isso
 * rola na horizontal, até `maxWeeks`.
 */
export function Heatmap({
  today,
  weekStartsOn,
  since,
  maxWeeks = 53,
  cell,
  color = 'var(--brand)',
  ariaLabel,
  gap = 3,
}: {
  today: DateKey
  weekStartsOn: 0 | 1
  /** primeiro dia com dados (início do uso ou criação da meta) */
  since: DateKey
  maxWeeks?: number
  cell: (date: DateKey) => HeatCell
  color?: string
  ariaLabel: string
  gap?: number
}) {
  const [box, boxWidth] = useElementWidth<HTMLDivElement>()
  const scroller = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ left: number; top: number; align: 'start' | 'center' | 'end'; cell: HeatCell } | null>(null)

  const lastStart = startOfWeek(today, weekStartsOn)
  // semanas com dados, da semana do início até a atual (diffDays(a, b) = a − b)
  const span = Math.floor(diffDays(lastStart, startOfWeek(since < today ? since : today, weekStartsOn)) / 7) + 1
  const avail = Math.max(0, boxWidth - LEFT)
  const fit = Math.max(1, Math.floor((avail + gap) / (TARGET_CELL + gap)))
  const count = Math.max(1, Math.min(maxWeeks, Math.max(fit, span)))
  const cellSize = count <= fit ? Math.max(TARGET_CELL, Math.min(MAX_CELL, Math.floor((avail + gap) / count) - gap)) : TARGET_CELL
  const pitch = cellSize + gap
  const width = LEFT + count * pitch - gap
  const height = TOP + 7 * pitch - gap

  const weeks = useMemo(
    () => Array.from({ length: count }, (_, i) => weekDates(addDays(lastStart, -7 * (count - 1 - i)))),
    [count, lastStart],
  )

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [count, cellSize])

  // Posição do tooltip calculada no evento (desconta a rolagem horizontal)
  // e alinhada pelas bordas para não sair da área visível.
  const showTip = (x: number, y: number, c: HeatCell) => {
    const el = scroller.current
    const visibleX = x - (el?.scrollLeft ?? 0)
    const viewport = el?.clientWidth ?? width
    const align = visibleX < 90 ? 'start' : visibleX > viewport - 90 ? 'end' : 'center'
    setHover({ left: visibleX, top: y - 6, align, cell: c })
  }

  // Rótulos de mês sem sobreposição; se o primeiro (mês parcial) colide, fica o seguinte.
  const labels: { x: number; text: string }[] = []
  weeks.forEach((week, i) => {
    const month = parseKey(week[0]).getMonth()
    if (i > 0 && month === parseKey(weeks[i - 1][0]).getMonth()) return
    const label = { x: LEFT + i * pitch, text: MONTHS_SHORT[month] }
    const last = labels[labels.length - 1]
    if (!last || label.x - last.x >= pitch * 3) labels.push(label)
    else if (labels.length === 1 && last.x === LEFT) labels[0] = label
  })
  const firstWeek = weeks[0] ?? []

  return (
    <div ref={box} className="relative">
      {boxWidth > 0 ? (
        <div ref={scroller} className="no-scrollbar overflow-x-auto" onScroll={() => setHover(null)}>
          <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
            {labels.map((m) => (
              <text key={`${m.x}-${m.text}`} x={m.x} y={11} className="fill-[var(--fg-muted)] text-[10px] font-medium">
                {m.text}
              </text>
            ))}
            {[1, 3, 5].map((row) =>
              firstWeek[row] ? (
                <text key={row} x={0} y={TOP + row * pitch + cellSize / 2} dy="0.32em" className="fill-[var(--fg-muted)] text-[10px]">
                  {WEEKDAYS_SHORT[parseKey(firstWeek[row]).getDay()]}
                </text>
              ) : null,
            )}
            {weeks.map((week, wi) =>
              week.map((date, di) => {
                const c = cell(date)
                if (c.kind === 'future') return null
                const x = LEFT + wi * pitch
                const y = TOP + di * pitch
                const tip = c.kind === 'before' ? { ...c, label: 'antes de começar' } : c
                const common = {
                  x,
                  y,
                  width: cellSize,
                  height: cellSize,
                  rx: 3,
                  onPointerEnter: (e: PointerEvent<SVGRectElement>) => e.pointerType === 'mouse' && showTip(x + cellSize / 2, y, tip),
                  onPointerLeave: (e: PointerEvent<SVGRectElement>) => e.pointerType === 'mouse' && setHover(null),
                  // toque: um toque mostra o dia (some ao rolar ou tocar em outro)
                  onClick: () => showTip(x + cellSize / 2, y, tip),
                }
                if (c.kind === 'before') return <rect key={date} {...common} fill={BEFORE_FILL} />
                if (c.kind === 'rest') {
                  return <rect key={date} {...common} x={x + 0.75} y={y + 0.75} width={cellSize - 1.5} height={cellSize - 1.5} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
                }
                return <rect key={date} {...common} fill={heatFill(c.level ?? 0, color)} />
              }),
            )}
          </svg>
        </div>
      ) : (
        <div style={{ height: TOP + 7 * (TARGET_CELL + gap) }} aria-hidden />
      )}
      {hover ? (
        <div
          className={cn(
            'pointer-events-none absolute z-10 -translate-y-full whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-pop',
            hover.align === 'center' ? '-translate-x-1/2' : hover.align === 'end' ? '-translate-x-full' : '',
          )}
          style={{ left: hover.align === 'start' ? Math.max(0, hover.left - 12) : hover.align === 'end' ? hover.left + 12 : hover.left, top: hover.top }}
          role="presentation"
        >
          <span className="font-bold">{formatDateMedium(hover.cell.date)}</span>
          <span className="text-muted"> · {hover.cell.label}</span>
        </div>
      ) : null}
      <HeatLegend color={color} />
    </div>
  )
}

export function HeatLegend({ color, restLabel = 'Folga' }: { color: string; restLabel?: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-[11px] text-muted">
      <span className="inline-flex items-center gap-1.5">
        <svg width={12} height={12} aria-hidden>
          <rect x={0.75} y={0.75} width={10.5} height={10.5} rx={2.5} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        </svg>
        {restLabel}
      </span>
      <span className="inline-flex items-center gap-1.5">
        Menos
        <svg width={5 * 15} height={12} aria-hidden>
          {[0, 1, 2, 3, 4].map((l) => (
            <rect key={l} x={l * 15} y={0} width={12} height={12} rx={3} fill={heatFill(l, color)} />
          ))}
        </svg>
        Mais
      </span>
    </div>
  )
}
