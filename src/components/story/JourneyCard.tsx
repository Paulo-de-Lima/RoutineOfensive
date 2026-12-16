import { ChevronRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { storyProgress } from '@/domain/story'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { Meter } from '@/components/ui/progress'
import { ChapterBadge } from './ChapterReader'

/** Resumo da Jornada no painel do dia: capítulo atual e quanto falta para o próximo. */
export function JourneyCard() {
  const engine = useEngine()
  const storyRead = useAppStore((s) => s.storyRead)
  const { current, next, progress, xpToNext } = storyProgress(engine.totalXp)
  const unread = current.n > storyRead
  return (
    <Link
      to="/jornada"
      className={cn('card press group block p-4 sm:p-5 hover:bg-surface-2/40', unread && 'ring-2')}
      style={{ '--tw-ring-color': `color-mix(in oklab, ${current.hue} 55%, transparent)` } as CSSProperties}
      aria-label={`Jornada: capítulo ${current.n}, ${current.title}${unread ? ' (novo capítulo para ler)' : ''}`}
    >
      <div className="flex items-center gap-3">
        <ChapterBadge chapter={current} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            {unread ? 'Novo capítulo!' : `Jornada · Capítulo ${current.n}`}
          </p>
          <p className="truncate text-[15px] font-bold">{current.title}</p>
        </div>
        <ChevronRight className="size-5 text-subtle transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
      </div>
      {next ? (
        <div className="mt-3">
          <Meter value={progress} color={next.hue} height={6} label="Progresso até o próximo capítulo" />
          <p className="mt-1.5 text-[11px] font-medium tabular-nums text-muted">Faltam {formatNumber(xpToNext)} XP para o próximo capítulo</p>
        </div>
      ) : null}
    </Link>
  )
}
