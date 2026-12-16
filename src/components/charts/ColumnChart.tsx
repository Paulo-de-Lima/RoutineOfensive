import { useState } from 'react'
import { cn } from '@/lib/utils'
import { useElementWidth } from './ChartCard'

export interface ColumnDatum {
  key: string
  label: string
  /** versão curta do rótulo (ex.: "Q" para "Qua"), usada quando falta espaço */
  shortLabel?: string
  sublabel?: string
  /** null = dia futuro (sem barra) */
  value: number | null
  valueLabel: string
  details?: string[]
  strong?: boolean
}

const MARGIN = { top: 24, right: 8, bottom: 38, left: 40 }
/** largura aproximada de um caractere a 11px (Plus Jakarta Sans) */
const CHAR_W = 6.4

/** Halo da cor da superfície: mantém o texto legível sobre barras e linhas. */
const halo = { paintOrder: 'stroke', stroke: 'var(--surface)', strokeWidth: 4, strokeLinejoin: 'round' } as const

/**
 * Rótulos do eixo X sem colisão: completos se couberem; senão a versão curta;
 * senão um a cada `step`, ancorado na última coluna (a mais recente).
 */
function axisLabels(data: ColumnDatum[], band: number): { short: boolean; step: number } {
  const need = (texts: (string | undefined)[]) => Math.max(0, ...texts.map((t) => (t ? t.length * CHAR_W + 6 : 0)))
  const sub = need(data.map((d) => d.sublabel))
  const full = Math.max(need(data.map((d) => d.label)), sub)
  if (full <= band) return { short: false, step: 1 }
  if (data.some((d) => d.shortLabel)) {
    const short = Math.max(need(data.map((d) => d.shortLabel ?? d.label)), sub)
    if (short <= band) return { short: true, step: 1 }
  }
  return { short: false, step: Math.max(1, Math.ceil(full / Math.max(band, 1))) }
}

function barPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

/**
 * Gráfico de colunas de uma série: barras finas (≤ 24px), topo arredondado,
 * grade discreta, linha de referência tracejada e rótulo só no destaque.
 */
export function ColumnChart({
  data,
  max,
  ticks,
  tickFormat,
  color = 'var(--brand)',
  reference,
  height = 220,
  ariaLabel,
}: {
  data: ColumnDatum[]
  max: number
  ticks: number[]
  tickFormat: (n: number) => string
  color?: string
  reference?: { value: number; label: string } | null
  height?: number
  ariaLabel: string
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotH = height - MARGIN.top - MARGIN.bottom
  const band = data.length ? plotW / data.length : 0
  const barW = Math.max(6, Math.min(24, band * 0.5))
  const safeMax = max > 0 ? max : 1
  const y = (v: number) => MARGIN.top + plotH - (Math.min(v, safeMax) / safeMax) * plotH
  const best = data.reduce<number | null>((acc, d, i) => (d.value !== null && d.value > 0 && (acc === null || d.value > (data[acc].value ?? 0)) ? i : acc), null)
  const activeDatum = active !== null ? data[active] : null
  const axis = axisLabels(data, band)

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 ? (
        <svg width={width} height={height} role="group" aria-label={ariaLabel} className="block overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} shapeRendering="crispEdges" />
              <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-[var(--fg-muted)] text-[11px] tabular-nums">
                {tickFormat(t)}
              </text>
            </g>
          ))}
          <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke="var(--axis)" strokeWidth={1} shapeRendering="crispEdges" />

          {data.map((d, i) => {
            const cx = MARGIN.left + band * i + band / 2
            const x = cx - barW / 2
            const v = d.value ?? 0
            const top = y(v)
            const h = y(0) - top
            const isActive = active === i
            return (
              <g key={d.key}>
                {d.value !== null && h > 0.5 ? (
                  <path
                    d={barPath(x, top, barW, h, 4)}
                    fill={color}
                    opacity={active !== null && !isActive ? 0.55 : 1}
                    className="transition-opacity duration-150"
                  />
                ) : null}
                {best === i && d.value !== null ? (
                  <text x={cx} y={top - 7} textAnchor="middle" className="fill-[var(--fg)] text-[11px] font-bold" style={halo}>
                    {d.valueLabel}
                  </text>
                ) : null}
                {(data.length - 1 - i) % axis.step === 0 ? (
                  <>
                    <text
                      x={cx}
                      y={height - MARGIN.bottom + 16}
                      textAnchor="middle"
                      className={cn('text-[11px]', d.strong ? 'fill-[var(--fg)] font-bold' : d.value === null ? 'fill-[var(--fg-subtle)]' : 'fill-[var(--fg-muted)]')}
                    >
                      {axis.short ? (d.shortLabel ?? d.label) : d.label}
                    </text>
                    {d.sublabel ? (
                      <text x={cx} y={height - MARGIN.bottom + 30} textAnchor="middle" className="fill-[var(--fg-subtle)] text-[10px] tabular-nums">
                        {d.sublabel}
                      </text>
                    ) : null}
                  </>
                ) : null}
                {/* área de interação maior que a barra */}
                <rect
                  x={MARGIN.left + band * i}
                  y={MARGIN.top - 8}
                  width={band}
                  height={plotH + 8 + MARGIN.bottom}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.label} ${d.sublabel ?? ''}: ${d.value === null ? 'ainda não chegou' : d.valueLabel}${d.details?.length ? '. ' + d.details.join('. ') : ''}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="cursor-default outline-none focus-visible:stroke-[var(--ring)] focus-visible:stroke-2"
                />
              </g>
            )
          })}

          {reference && reference.value > 0 ? (
            <g pointerEvents="none">
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(reference.value)}
                y2={y(reference.value)}
                stroke="var(--fg-muted)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text x={width - MARGIN.right} y={y(reference.value) - 6} textAnchor="end" className="fill-[var(--fg-muted)] text-[11px] font-semibold" style={halo}>
                {reference.label}
              </text>
            </g>
          ) : null}
        </svg>
      ) : null}

      {activeDatum && width > 0 ? (
        <div
          className="pointer-events-none absolute z-10 min-w-32 -translate-x-1/2 -translate-y-full rounded-xl border border-border bg-surface px-3 py-2 shadow-pop"
          style={{
            left: Math.min(Math.max(MARGIN.left + band * (active ?? 0) + band / 2, 70), width - 70),
            top: Math.max(y(activeDatum.value ?? 0) - 10, 4),
          }}
          role="presentation"
        >
          <p className="text-sm font-bold tabular-nums">{activeDatum.value === null ? '—' : activeDatum.valueLabel}</p>
          <p className="text-xs text-muted">
            {activeDatum.label} {activeDatum.sublabel}
          </p>
          {activeDatum.details?.map((line) => (
            <p key={line} className="mt-0.5 text-xs text-muted">
              {line}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Escala "bonita" para o eixo Y: devolve o máximo e 3–4 marcas. */
export function niceScale(maxValue: number, count = 4): { max: number; ticks: number[] } {
  if (maxValue <= 0) return { max: 1, ticks: [0, 1] }
  const raw = maxValue / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const max = Math.ceil(maxValue / step) * step
  const ticks: number[] = []
  for (let t = 0; t <= max + step / 2; t += step) ticks.push(Math.round(t * 100) / 100)
  return { max, ticks }
}
