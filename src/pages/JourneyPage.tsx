import { BookOpen, Sparkles } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CHAPTERS, storyProgress } from '@/domain/story'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useUi } from '@/store/uiStore'
import { ChapterBadge } from '@/components/story/ChapterReader'
import { Button } from '@/components/ui/Button'
import { Meter } from '@/components/ui/progress'

const STEP = 112 // distância vertical entre capítulos (px)
const TOP = 56
const xOf = (i: number) => 50 + Math.sin(i * 1.05) * 24 // posição horizontal (%)

export default function JourneyPage() {
  const engine = useEngine()
  const storyRead = useAppStore((s) => s.storyRead)
  const openChapter = useUi((s) => s.openChapter)
  const story = storyProgress(engine.totalXp)
  const { current, next } = story
  const unread = current.n > storyRead
  // Com vários capítulos por ler, a leitura continua do primeiro deles.
  const firstUnread = Math.min(storyRead + 1, current.n)

  const height = TOP * 2 + STEP * (CHAPTERS.length - 1)
  // Caminho em curvas suaves ligando os capítulos.
  const pts = CHAPTERS.map((_, i) => ({ x: xOf(i), y: TOP + i * STEP }))
  const curve = (from: number, to: number) =>
    pts.slice(from, to + 1).reduce((d, p, i, arr) => {
      if (i === 0) return `M ${p.x} ${p.y}`
      const prev = arr[i - 1]
      const my = (prev.y + p.y) / 2
      return `${d} C ${prev.x} ${my}, ${p.x} ${my}, ${p.x} ${p.y}`
    }, '')

  return (
    <div className="space-y-6">
      <header className="stagger">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Jornada</h1>
        <p className="mt-0.5 text-sm text-muted">Cada meta cumprida leva a história adiante.</p>
      </header>

      <section
        className="card relative animate-page-in overflow-hidden p-5 sm:p-6"
        aria-label="Capítulo atual"
        style={{ animationDelay: '60ms' }}
      >
        <div
          className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full opacity-60 blur-3xl"
          style={{ background: `color-mix(in oklab, ${current.hue} 40%, transparent)` }}
          aria-hidden
        />
        <div className="relative flex items-center gap-4">
          <ChapterBadge chapter={current} size={68} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
              Capítulo {current.n} · {current.place}
            </p>
            <p className="truncate text-xl font-extrabold tracking-tight">{current.title}</p>
          </div>
        </div>
        <div className="relative mt-4">
          {next ? (
            <>
              <Meter value={story.progress} color={next.hue} height={8} label="Progresso até o próximo capítulo" />
              <p className="mt-1.5 text-xs font-medium tabular-nums text-muted">
                Faltam {formatNumber(story.xpToNext)} XP para o capítulo {next.n} (nível {next.level})
              </p>
            </>
          ) : (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
              <Sparkles className="size-4 text-coin" aria-hidden /> Você chegou ao fim da jornada.
            </p>
          )}
        </div>
        <Button className="relative mt-4 w-full sm:w-auto" onClick={() => openChapter(unread ? firstUnread : current.n)}>
          <BookOpen className="size-4" aria-hidden />
          {!unread ? 'Reler o capítulo' : firstUnread < current.n ? `Continuar a história (capítulo ${firstUnread})` : 'Ler o novo capítulo'}
        </Button>
      </section>

      <section aria-label="Capítulos" className="relative mx-auto w-full max-w-md">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d={curve(0, CHAPTERS.length - 1)} fill="none" stroke="var(--surface-3)" strokeWidth={6} strokeDasharray="2 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {story.unlocked > 1 ? (
            <path d={curve(0, story.unlocked - 1)} fill="none" stroke="var(--brand)" strokeWidth={6} strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.85} />
          ) : null}
        </svg>
        <ol className="relative" style={{ height }}>
          {CHAPTERS.map((ch, i) => {
            const open = ch.n <= story.unlocked
            const isCurrent = ch.n === story.unlocked
            const isNew = open && ch.n > storyRead
            const x = xOf(i)
            const labelLeft = x > 50
            return (
              <li
                key={ch.n}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center"
                style={{ left: `${x}%`, top: TOP + i * STEP }}
              >
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => openChapter(ch.n)}
                  className={cn('press relative rounded-full disabled:cursor-default', isCurrent && 'ring-4 ring-offset-4 ring-offset-bg')}
                  style={{ '--tw-ring-color': `color-mix(in oklab, ${ch.hue} 45%, transparent)` } as CSSProperties}
                  aria-label={open ? `Capítulo ${ch.n}: ${ch.title}${isNew ? ' (novo)' : ''}` : `Capítulo ${ch.n}, liberado no nível ${ch.level}`}
                >
                  <ChapterBadge
                    chapter={ch}
                    locked={!open}
                    size={isCurrent ? 72 : 58}
                    className="animate-page-in"
                    style={{ animationDelay: `${120 + i * 45}ms` }}
                  />
                  {isNew ? (
                    <span className="absolute -right-2 -top-1 animate-pop rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white shadow-pop">
                      Novo
                    </span>
                  ) : null}
                </button>
                <div
                  className={cn(
                    'absolute top-1/2 w-36 -translate-y-1/2 animate-page-in',
                    labelLeft ? 'right-full mr-3 text-right' : 'left-full ml-3',
                  )}
                  style={{ animationDelay: `${160 + i * 45}ms` }}
                  aria-hidden
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-subtle">Capítulo {ch.n}</p>
                  <p className={cn('text-sm font-bold leading-tight', !open && 'text-subtle')}>{open ? ch.title : `Nível ${ch.level}`}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
