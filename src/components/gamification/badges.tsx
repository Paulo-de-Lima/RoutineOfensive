import { Coins, Flame, Shield, UserRound } from 'lucide-react'
import { formatCompact, formatNumber } from '@/lib/format'
import { cn, firstGrapheme } from '@/lib/utils'
import { Tip } from '@/components/ui/controls'

export function StreakChip({ count, lit, className }: { count: number; lit: boolean; className?: string }) {
  return (
    <Tip label={lit ? `Ofensiva de ${count} dias — hoje já conta!` : `Ofensiva de ${count} dias — registre algo hoje para manter`}>
      <span
        className={cn(
          'inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-sm font-bold tabular-nums',
          lit ? 'bg-[color-mix(in_oklab,var(--brand)_14%,transparent)] text-fg' : 'bg-surface-2 text-muted',
          className,
        )}
        aria-label={`Ofensiva: ${count} dias${lit ? ', hoje garantido' : ', pendente hoje'}`}
      >
        <Flame className={cn('size-4', lit ? 'fill-brand text-brand' : 'text-subtle')} aria-hidden />
        {formatNumber(count)}
      </span>
    </Tip>
  )
}

export function CoinChip({ value, className }: { value: number; className?: string }) {
  return (
    <Tip label="Moedas para trocar por recompensas na loja">
      <span
        className={cn('inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-sm font-bold tabular-nums', className)}
        aria-label={`${formatNumber(value)} moedas`}
      >
        <Coins className="size-4 text-coin" aria-hidden />
        {formatCompact(value)}
      </span>
    </Tip>
  )
}

export function ShieldChip({ value, className }: { value: number; className?: string }) {
  return (
    <Tip label="Escudos protegem sua ofensiva quando você perde um dia">
      <span
        className={cn('inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-sm font-bold tabular-nums', className)}
        aria-label={`${value} escudos`}
      >
        <Shield className={cn('size-4', value > 0 ? 'fill-[color-mix(in_oklab,var(--cat-blue)_30%,transparent)] text-[var(--cat-blue)]' : 'text-subtle')} aria-hidden />
        {value}
      </span>
    </Tip>
  )
}

/** Avatar com a inicial e o anel de progresso do nível. */
export function LevelAvatar({ name, level, progress, size = 44 }: { name: string; level: number; progress: number; size?: number }) {
  const stroke = 3
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  // sem nome: um ícone neutro no lugar da inicial
  const initial = firstGrapheme(name.trim()).toUpperCase()
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'color-mix(in oklab, var(--xp) 20%, transparent)' }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, progress))}
          style={{ stroke: 'var(--xp)', transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div
        className="absolute inset-[5px] grid place-items-center rounded-full bg-surface-2 font-extrabold text-fg"
        style={{ fontSize: Math.round(size * 0.34) }}
      >
        {initial || <UserRound className="text-muted" style={{ width: size * 0.42, height: size * 0.42 }} aria-hidden />}
      </div>
      <span className="absolute -bottom-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-surface bg-xp-strong px-1 text-[10px] font-extrabold text-white">
        {level}
      </span>
    </div>
  )
}
