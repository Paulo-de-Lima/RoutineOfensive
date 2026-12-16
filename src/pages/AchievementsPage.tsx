import {
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  CircleCheck,
  Clock3,
  Coins,
  Crown,
  Flame,
  Gift,
  ListTodo,
  Lock,
  Medal,
  Pencil,
  Plus,
  Repeat,
  Rocket,
  Shield,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { achievementStatuses, type AchievementIcon, type AchievementStatus, type AchievementTier } from '@/domain/achievements'
import type { Reward } from '@/domain/types'
import { MAX_SHIELDS, SHIELD_COST, totalXpForLevel } from '@/domain/xp'
import { formatNumber, relativeDay } from '@/lib/format'
import { celebrate, sfx, vibrate } from '@/lib/feedback'
import { cn, firstGrapheme } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useFx } from '@/store/fxStore'
import { LevelAvatar } from '@/components/gamification/badges'
import { Button } from '@/components/ui/Button'
import { Input, Label, Segmented } from '@/components/ui/controls'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { Meter } from '@/components/ui/progress'

const ICONS: Record<AchievementIcon, LucideIcon> = {
  target: Target,
  star: Star,
  flame: Flame,
  crown: Crown,
  medal: Medal,
  check: CircleCheck,
  repeat: Repeat,
  calendar: CalendarCheck,
  clock: Clock3,
  list: ListTodo,
  rocket: Rocket,
  book: BookOpen,
  trending: TrendingUp,
  gift: Gift,
  zap: Zap,
}

const TIER: Record<AchievementTier, { label: string; ring: string; bg: string }> = {
  bronze: { label: 'Bronze', ring: '#c47a3a', bg: 'linear-gradient(135deg,#f3c79c,#c47a3a)' },
  silver: { label: 'Prata', ring: '#8d99ab', bg: 'linear-gradient(135deg,#eef1f6,#8d99ab)' },
  gold: { label: 'Ouro', ring: '#d49b00', bg: 'linear-gradient(135deg,#ffe58a,#d49b00)' },
}

export default function AchievementsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('aba') === 'loja' ? 'loja' : 'conquistas'
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Conquistas</h1>
        <p className="mt-0.5 text-sm text-muted">Seu progresso, suas medalhas e as recompensas que você definiu.</p>
      </header>
      <LevelHero />
      <Segmented
        ariaLabel="Seção"
        value={tab}
        onChange={(v) => setParams(v === 'loja' ? { aba: 'loja' } : {}, { replace: true })}
        options={[
          { value: 'conquistas', label: 'Medalhas', icon: <Trophy /> },
          { value: 'loja', label: 'Loja de recompensas', icon: <Gift /> },
        ]}
      />
      {tab === 'loja' ? <Shop /> : <Medals />}
    </div>
  )
}

function LevelHero() {
  const engine = useEngine()
  const name = useAppStore((s) => s.settings.name)
  const unlocked = useAppStore((s) => Object.keys(s.unlocked).length)
  const { level, streak } = engine
  return (
    <section className="card relative overflow-hidden p-5 sm:p-6" aria-label="Seu nível">
      <div
        className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full opacity-60 blur-3xl"
        style={{ background: 'color-mix(in oklab, var(--xp) 35%, transparent)' }}
        aria-hidden
      />
      <div className="relative flex flex-wrap items-center gap-5">
        <LevelAvatar name={name} level={level.level} progress={level.progress} size={72} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-muted">Nível {level.level}</p>
          <p className="text-2xl font-extrabold tracking-tight">{level.title}</p>
          <div className="mt-3 max-w-md">
            <Meter value={level.progress} color="var(--xp)" height={8} label="Progresso até o próximo nível" />
            <p className="mt-1.5 text-xs font-medium tabular-nums text-muted">
              {formatNumber(level.current)} / {formatNumber(level.needed)} XP · faltam {formatNumber(level.needed - level.current)} para o nível {level.level + 1}
            </p>
          </div>
        </div>
      </div>
      <dl className="relative mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
        <HeroStat icon={<Zap className="text-xp" />} label="XP total" value={formatNumber(engine.totalXp)} sub={`nível ${level.level + 1} em ${formatNumber(totalXpForLevel(level.level + 1))} XP`} />
        <HeroStat icon={<Flame className="text-brand" />} label="Ofensiva" value={`${streak.current} dias`} sub={`recorde ${streak.best}`} />
        <HeroStat icon={<Coins className="text-coin" />} label="Moedas" value={formatNumber(engine.coins)} sub={`${formatNumber(engine.coinsSpent)} gastas`} />
        <HeroStat icon={<Award className="text-[var(--cat-blue)]" />} label="Medalhas" value={`${unlocked}/${achievementStatuses(engine).length}`} sub={`${streak.shields} ${streak.shields === 1 ? 'escudo' : 'escudos'}`} />
      </dl>
    </section>
  )
}

function HeroStat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted [&_svg]:size-4">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 text-lg font-bold">{value}</dd>
      <dd className="text-[11px] text-subtle">{sub}</dd>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Medals() {
  const engine = useEngine()
  const statuses = useMemo(() => achievementStatuses(engine), [engine])
  const unlocked = statuses.filter((s) => s.unlockedAt !== null).sort((a, b) => (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))
  const locked = statuses.filter((s) => s.unlockedAt === null).sort((a, b) => b.current / b.def.target - a.current / a.def.target)
  return (
    <div className="space-y-6">
      {unlocked.length ? (
        <section aria-labelledby="unlocked-title">
          <h2 id="unlocked-title" className="mb-3 text-[15px] font-bold tracking-tight">
            Desbloqueadas <span className="text-[13px] font-semibold text-muted">{unlocked.length}</span>
          </h2>
          <ul className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3">
            {unlocked.map((s) => (
              <MedalCard key={s.def.id} status={s} today={engine.today} />
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="locked-title">
        <h2 id="locked-title" className="mb-3 text-[15px] font-bold tracking-tight">
          Próximas <span className="text-[13px] font-semibold text-muted">{locked.length}</span>
        </h2>
        <ul className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3">
          {locked.map((s) => (
            <MedalCard key={s.def.id} status={s} today={engine.today} />
          ))}
        </ul>
      </section>
    </div>
  )
}

function MedalCard({ status, today }: { status: AchievementStatus; today: string }) {
  const { def, current, unlockedAt } = status
  const Icon = ICONS[def.icon]
  const tier = TIER[def.tier]
  const done = unlockedAt !== null
  const date = unlockedAt ? new Date(unlockedAt) : null
  const dateKey = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : null
  return (
    <li className={cn('card flex gap-3.5 p-4', !done && 'bg-surface')}>
      <div
        className={cn('relative grid size-12 shrink-0 place-items-center rounded-full', !done && 'grayscale')}
        style={{ background: done ? tier.bg : 'var(--surface-2)', boxShadow: done ? `0 0 0 3px color-mix(in oklab, ${tier.ring} 30%, transparent)` : undefined }}
        aria-hidden
      >
        <Icon className={cn('size-6', done ? 'text-[#2a1a05]' : 'text-subtle')} />
        {!done ? (
          <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-surface bg-surface-3">
            <Lock className="size-2.5 text-muted" />
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-bold leading-snug">{def.title}</p>
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-subtle">{tier.label}</span>
        </div>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">{def.description}</p>
        {done ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-success-text">
            <Check className="size-3.5" strokeWidth={3} aria-hidden /> {dateKey ? relativeDay(dateKey, today) : ''} · +{def.coins} moedas
          </p>
        ) : (
          <div className="mt-2.5">
            <Meter value={current / def.target} color="var(--xp)" height={5} label={`Progresso de ${def.title}`} />
            <p className="mt-1 flex justify-between text-[11px] font-medium tabular-nums text-muted">
              <span>
                {formatNumber(def.id.startsWith('hours') ? Math.floor(current / 60) : current)}/{formatNumber(def.id.startsWith('hours') ? def.target / 60 : def.target)}
                {def.id.startsWith('hours') ? 'h' : ''}
              </span>
              <span>+{def.coins} moedas</span>
            </p>
          </div>
        )}
      </div>
    </li>
  )
}

/* ------------------------------------------------------------------ */

function Shop() {
  const engine = useEngine()
  const rewards = useAppStore((s) => s.rewards)
  const purchases = useAppStore((s) => s.purchases)
  const buyReward = useAppStore((s) => s.buyReward)
  const buyShield = useAppStore((s) => s.buyShield)
  const deleteReward = useAppStore((s) => s.deleteReward)
  const toast = useFx((s) => s.toast)
  const [confirm, setConfirm] = useState<Reward | 'shield' | null>(null)
  const [editing, setEditing] = useState<Reward | 'new' | null>(null)
  const coins = engine.coins
  const shieldsFull = engine.streak.shields >= MAX_SHIELDS

  const doBuy = () => {
    if (!confirm) return
    if (confirm === 'shield') {
      buyShield()
      toast({ title: 'Escudo garantido!', description: 'Ele protege automaticamente um dia perdido.', icon: '🛡️', tone: 'success' })
    } else {
      buyReward(confirm.id)
      toast({ title: 'Recompensa resgatada!', description: `${confirm.title} — aproveite, você mereceu.`, icon: confirm.icon, tone: 'success' })
      celebrate('small')
    }
    sfx.coin()
    vibrate([10, 30, 10])
    setConfirm(null)
  }

  const history = [...purchases].sort((a, b) => b.at - a.at).slice(0, 15)

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--coin)_18%,transparent)]">
            <Coins className="size-6 text-coin" aria-hidden />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-muted">Seu saldo</p>
            <p className="text-2xl font-extrabold tracking-tight">{formatNumber(coins)} moedas</p>
          </div>
        </div>
        <p className="max-w-sm text-[13px] text-muted">Cada XP ganho vira 1 moeda, e medalhas dão bônus. Defina recompensas que te motivam de verdade.</p>
      </div>

      <section aria-labelledby="rewards-title">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="rewards-title" className="text-[15px] font-bold tracking-tight">
            Recompensas
          </h2>
          <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> Nova recompensa
          </Button>
        </div>
        <ul className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3">
          <RewardCard
            icon="🛡️"
            title="Escudo de ofensiva"
            subtitle={`Você tem ${engine.streak.shields}/${MAX_SHIELDS}`}
            cost={SHIELD_COST}
            coins={coins}
            disabled={shieldsFull}
            disabledLabel="Estoque cheio"
            onBuy={() => setConfirm('shield')}
            special
          />
          {rewards.map((r) => (
            <RewardCard
              key={r.id}
              icon={r.icon}
              title={r.title}
              cost={r.cost}
              coins={coins}
              onBuy={() => setConfirm(r)}
              onEdit={() => setEditing(r)}
              onDelete={() => {
                deleteReward(r.id)
                toast({ title: 'Recompensa removida', description: r.title, icon: '🗑️' })
              }}
            />
          ))}
        </ul>
      </section>

      <section className="card p-4 sm:p-5" aria-labelledby="history-title">
        <h2 id="history-title" className="mb-3 text-[15px] font-bold tracking-tight">
          Histórico de resgates
        </h2>
        {history.length ? (
          <ul className="divide-y divide-border">
            {history.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="text-xl" aria-hidden>
                  {p.icon}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{p.title}</span>
                <span className="text-xs text-muted">{relativeDay(p.date, engine.today)}</span>
                <span className="w-20 text-right font-semibold tabular-nums">−{formatNumber(p.cost)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nenhum resgate ainda. Junte moedas e se dê um presente!</p>
        )}
      </section>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === 'shield' ? 'Comprar escudo?' : 'Resgatar recompensa?'}
        description={
          confirm === 'shield'
            ? `O escudo custa ${SHIELD_COST} moedas e salva sua ofensiva num dia perdido.`
            : confirm
              ? `${confirm.icon} ${confirm.title} por ${formatNumber(confirm.cost)} moedas. Saldo depois: ${formatNumber(coins - confirm.cost)}.`
              : ''
        }
        confirmLabel={confirm === 'shield' ? 'Comprar' : 'Resgatar'}
        onConfirm={doBuy}
      />

      <RewardEditor reward={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

function RewardCard({
  icon,
  title,
  subtitle,
  cost,
  coins,
  onBuy,
  onEdit,
  onDelete,
  disabled = false,
  disabledLabel,
  special = false,
}: {
  icon: string
  title: string
  subtitle?: string
  cost: number
  coins: number
  onBuy: () => void
  onEdit?: () => void
  onDelete?: () => void
  disabled?: boolean
  disabledLabel?: string
  special?: boolean
}) {
  const missing = cost - coins
  const affordable = missing <= 0
  return (
    <li className={cn('card flex flex-col p-4', special && 'border-[color-mix(in_oklab,var(--cat-blue)_35%,transparent)]')}>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-2xl" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-snug">{title}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold">
            <Coins className="size-3.5 text-coin" aria-hidden /> {formatNumber(cost)}
            {subtitle ? <span className="ml-1 font-normal text-muted">· {subtitle}</span> : null}
          </p>
        </div>
        {onEdit ? (
          <div className="-mr-1.5 -mt-1.5 flex">
            <Button variant="ghost" size="icon-sm" aria-label={`Editar ${title}`} onClick={onEdit}>
              <Pencil className="size-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${title}`} onClick={onDelete}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ) : special ? (
          <Shield className="size-5 text-[var(--cat-blue)]" aria-hidden />
        ) : null}
      </div>
      <div className="mt-4">
        {!affordable ? <Meter value={coins / cost} color="var(--coin)" height={4} label="Moedas acumuladas para esta recompensa" className="mb-2.5" /> : null}
        <Button className="w-full" size="sm" variant={affordable && !disabled ? 'primary' : 'secondary'} disabled={!affordable || disabled} onClick={onBuy}>
          {disabled ? disabledLabel : affordable ? 'Resgatar' : `Faltam ${formatNumber(missing)}`}
        </Button>
      </div>
    </li>
  )
}

function RewardEditor({ reward, onClose }: { reward: Reward | 'new' | null; onClose: () => void }) {
  return (
    <Modal open={reward !== null} onOpenChange={(o) => !o && onClose()} title={reward === 'new' ? 'Nova recompensa' : 'Editar recompensa'} size="sm">
      {reward ? <RewardForm key={reward === 'new' ? 'new' : reward.id} reward={reward === 'new' ? null : reward} onClose={onClose} /> : null}
    </Modal>
  )
}

const COST_PRESETS = [50, 100, 200, 500, 1000]
const REWARD_EMOJIS = ['🎁', '📺', '🎮', '🍰', '🍕', '☕', '🛍️', '🎬', '📚', '🏖️', '💆', '🎧']

function RewardForm({ reward, onClose }: { reward: Reward | null; onClose: () => void }) {
  const addReward = useAppStore((s) => s.addReward)
  const updateReward = useAppStore((s) => s.updateReward)
  const [title, setTitle] = useState(reward?.title ?? '')
  const [icon, setIcon] = useState(reward?.icon ?? '🎁')
  const [cost, setCost] = useState(reward?.cost ?? 100)

  const save = () => {
    if (!title.trim() || cost < 1) return
    const data = { title: title.trim(), icon: firstGrapheme(icon) || '🎁', cost: Math.round(cost) }
    if (reward) updateReward(reward.id, data)
    else addReward(data)
    onClose()
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="space-y-4"
    >
      <div>
        <span className="mb-1.5 block text-[13px] font-semibold">Ícone</span>
        <div className="flex flex-wrap gap-1.5">
          {REWARD_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => setIcon(e)}
              aria-label={`Usar ${e}`}
              aria-pressed={icon === e}
              className={cn('grid size-9 place-items-center rounded-lg text-lg hover:bg-surface-2', icon === e && 'bg-surface-3')}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label htmlFor="reward-title">Recompensa</Label>
        <Input id="reward-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Pedir minha comida favorita" />
      </div>
      <div>
        <Label htmlFor="reward-cost">Custo em moedas</Label>
        <Input id="reward-cost" type="number" inputMode="numeric" min={1} value={cost} onChange={(e) => setCost(Math.max(0, Math.round(Number(e.target.value) || 0)))} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {COST_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setCost(p)}
              className={cn(
                'h-7 rounded-full border border-border px-2.5 text-xs font-semibold text-muted hover:bg-surface-2',
                cost === p && 'border-transparent bg-primary text-primary-fg hover:bg-primary',
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted">Referência: um dia bem cumprido rende cerca de 80–150 moedas.</p>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!title.trim() || cost < 1}>
          Salvar
        </Button>
      </div>
    </form>
  )
}
