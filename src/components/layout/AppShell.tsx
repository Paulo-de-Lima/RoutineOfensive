import { Plus, Settings, Square, Timer } from 'lucide-react'
import { Suspense, useMemo } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { formatClock, formatMinutes, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useNow, useTimerControls } from '@/hooks/useTimer'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useToday } from '@/store/fxStore'
import { useLongTimer } from '@/store/timerStore'
import { useUi } from '@/store/uiStore'
import { CoinChip, LevelAvatar, ShieldChip, StreakChip } from '@/components/gamification/badges'
import { GoalDaySheet } from '@/components/goals/GoalDaySheet'
import { GoalFormDialog } from '@/components/goals/GoalForm'
import { TaskEditorDialog } from '@/components/tasks/TaskEditor'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { Meter } from '@/components/ui/progress'
import { Logo, LogoMark } from './Logo'
import { NAV_ITEMS, PAGE_TITLES } from './nav'

export function AppShell() {
  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#conteudo"
        className="sr-only z-[80] rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Pular para o conteúdo
      </a>
      <Sidebar />
      <MobileTopBar />
      <main id="conteudo" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-3 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
      <TimerPill />
      <LongTimerConfirm />
      <GoalFormDialog />
      <GoalDaySheet />
      <TaskEditorDialog />
      <ScrollRestoration />
    </div>
  )
}

function PageFallback() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-2" />
      <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />
      <div className="h-64 animate-pulse rounded-2xl bg-surface-2" />
    </div>
  )
}

function usePendingTaskCount(): number {
  const tasks = useAppStore((s) => s.tasks)
  const today = useToday()
  return useMemo(() => tasks.filter((t) => !t.done && t.due !== null && t.due <= today).length, [tasks, today])
}

/* ------------------------------------------------------------------ */
/* Desktop                                                             */
/* ------------------------------------------------------------------ */

function Sidebar() {
  const pending = usePendingTaskCount()
  const openNewGoal = useUi((s) => s.openNewGoal)
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
      <div className="px-5 pb-4 pt-6">
        <Link to="/" aria-label="Rotina Ofensiva — início" className="rounded-lg">
          <Logo />
        </Link>
      </div>
      <nav aria-label="Principal" className="flex flex-col gap-0.5 px-3">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
                isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={cn('size-[18px]', isActive && 'text-brand')} aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.to === '/tarefas' && pending > 0 ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-surface-3 px-1.5 text-[11px] font-bold tabular-nums text-fg">
                    {pending}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="px-3 pt-4">
        <Button variant="outline" className="w-full justify-start gap-2 px-3" onClick={() => openNewGoal()}>
          <Plus className="size-4" aria-hidden /> Nova meta
        </Button>
      </div>
      <div className="mt-auto p-3">
        <SidebarProfile />
        <NavLink
          to="/ajustes"
          className={({ isActive }) =>
            cn(
              'mt-1 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
              isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
            )
          }
        >
          <Settings className="size-[18px]" aria-hidden /> Ajustes
        </NavLink>
      </div>
    </aside>
  )
}

function SidebarProfile() {
  const engine = useEngine()
  const name = useAppStore((s) => s.settings.name)
  const { level, streak } = engine
  return (
    <Link to="/conquistas" className="block rounded-2xl border border-border bg-bg p-3 transition-colors hover:bg-surface-2">
      <div className="flex items-center gap-3">
        <LevelAvatar name={name} level={level.level} progress={level.progress} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{name || level.title}</p>
          <p className="truncate text-xs text-muted">{name ? `Nível ${level.level} · ${level.title}` : `Nível ${level.level}`}</p>
        </div>
      </div>
      <div className="mt-3">
        <Meter value={level.progress} color="var(--xp)" height={6} label="Progresso do nível" />
        <p className="mt-1.5 text-[11px] font-medium tabular-nums text-muted">
          {formatNumber(level.current)} / {formatNumber(level.needed)} XP para o nível {level.level + 1}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <StreakChip count={streak.current} lit={streak.extendedToday} className="h-7 text-[13px]" />
        <CoinChip value={engine.coins} className="h-7 text-[13px]" />
        <ShieldChip value={streak.shields} className="h-7 text-[13px]" />
      </div>
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* Celular                                                             */
/* ------------------------------------------------------------------ */

function MobileTopBar() {
  const { pathname } = useLocation()
  const engine = useEngine()
  const base = '/' + (pathname.split('/')[1] ?? '')
  const title = PAGE_TITLES[base] ?? 'Rotina Ofensiva'
  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-border bg-[color-mix(in_oklab,var(--bg)_86%,transparent)] backdrop-blur-xl lg:hidden">
      <div className="flex h-14 items-center gap-2 px-4 sm:px-6">
        <Link to="/" aria-label="Início" className="rounded-lg">
          <LogoMark size={28} />
        </Link>
        <span className="ml-1 truncate text-base font-bold tracking-tight">{title}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <StreakChip count={engine.streak.current} lit={engine.streak.extendedToday} />
          <CoinChip value={engine.coins} />
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            className="grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <Settings className="size-5" />
          </Link>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const pending = usePendingTaskCount()
  return (
    <nav
      aria-label="Principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-[color-mix(in_oklab,var(--surface)_92%,transparent)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                  isActive ? 'text-fg' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-7 w-12 place-items-center rounded-full transition-colors',
                      isActive && 'bg-[color-mix(in_oklab,var(--brand)_15%,transparent)]',
                    )}
                  >
                    <item.icon className={cn('size-5', isActive && 'text-brand')} aria-hidden />
                  </span>
                  {item.label}
                  {item.to === '/tarefas' && pending > 0 ? (
                    <span className="absolute right-[calc(50%-1.6rem)] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#c22d2e] px-1 text-[10px] font-bold text-white">
                      {pending > 9 ? '9+' : pending}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Cronômetro global                                                   */
/* ------------------------------------------------------------------ */

function TimerPill() {
  const timer = useAppStore((s) => s.timer)
  const goal = useAppStore((s) => s.goals.find((g) => g.id === s.timer?.goalId))
  const openDaySheet = useUi((s) => s.openDaySheet)
  const now = useNow(!!timer)
  const { stop } = useTimerControls()
  if (!timer || !goal) return null
  const seconds = (now - timer.startedAt) / 1000
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-6 lg:left-64 lg:right-auto lg:px-10">
      <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-1 pl-1.5 shadow-pop">
        <button
          onClick={() => openDaySheet(goal.id, timer.date)}
          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left hover:bg-surface-2"
        >
          <span className="relative grid size-8 place-items-center rounded-full bg-[color-mix(in_oklab,var(--brand)_16%,transparent)]">
            <Timer className="size-4 text-brand" aria-hidden />
            <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-pulse rounded-full bg-brand" />
          </span>
          <span className="max-w-36 truncate text-sm font-semibold">{goal.title}</span>
          <span className="text-sm font-bold tabular-nums">{formatClock(seconds)}</span>
        </button>
        <Button size="sm" variant="primary" className="rounded-full" onClick={(e) => stop(e.currentTarget)}>
          <Square className="size-3.5 fill-current" aria-hidden /> Parar
        </Button>
      </div>
    </div>
  )
}

function LongTimerConfirm() {
  const minutes = useLongTimer((s) => s.minutes)
  const close = useLongTimer((s) => s.close)
  const { commit, cancel } = useTimerControls()
  return (
    <ConfirmDialog
      open={minutes !== null}
      onOpenChange={(open) => !open && close()}
      title="Cronômetro ligado por muito tempo"
      description={`O cronômetro está rodando há ${formatMinutes(minutes ?? 0)}. Talvez você tenha esquecido de parar. Deseja registrar esse tempo mesmo assim? Se descartar, você pode lançar o tempo certo manualmente.`}
      confirmLabel={`Registrar ${formatMinutes(minutes ?? 0)}`}
      cancelLabel="Descartar"
      onConfirm={() => {
        commit(minutes ?? undefined)
        close()
      }}
      onCancel={() => {
        cancel()
        close()
      }}
    />
  )
}
