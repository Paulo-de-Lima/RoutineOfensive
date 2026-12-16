import { ChartColumn, Table2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { cn } from '@/lib/utils'

/** Cartão de gráfico com alternância para a versão em tabela (gêmea acessível). */
export function ChartCard({
  title,
  subtitle,
  controls,
  table,
  children,
  className,
}: {
  title: string
  subtitle?: ReactNode
  controls?: ReactNode
  table?: ReactNode
  children: ReactNode
  className?: string
}) {
  const [showTable, setShowTable] = useState(false)
  return (
    <figure className={cn('card p-4 sm:p-5', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <figcaption className="min-w-0">
          <h3 className="text-[15px] font-bold tracking-tight">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
        </figcaption>
        <div className="flex items-center gap-2">
          {controls}
          {table ? (
            <button
              onClick={() => setShowTable((v) => !v)}
              aria-pressed={showTable}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              {showTable ? <ChartColumn className="size-3.5" aria-hidden /> : <Table2 className="size-3.5" aria-hidden />}
              {showTable ? 'Gráfico' : 'Tabela'}
            </button>
          ) : null}
        </div>
      </div>
      {showTable && table ? <div className="overflow-x-auto">{table}</div> : children}
    </figure>
  )
}

/** Largura atual de um elemento (para gráficos responsivos). */
export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

/** `compact`: poucas colunas curtas — cabe no celular sem rolagem horizontal. */
export function DataTable({ head, rows, compact = false }: { head: string[]; rows: ReactNode[][]; compact?: boolean }) {
  return (
    <table className={cn('w-full text-left text-[13px]', !compact && 'min-w-[420px]')}>
      <thead>
        <tr className="border-b border-border text-xs text-muted">
          {head.map((h, i) => (
            <th key={h} scope="col" className={cn('py-2 pr-3 font-semibold', i > 0 && 'text-right')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className="border-b border-border last:border-0">
            {row.map((cell, c) => (
              <td key={c} className={cn('py-2 pr-3', c > 0 ? 'text-right tabular-nums' : 'font-medium')}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
