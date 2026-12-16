import { ChevronLeft, ChevronRight, Lock, Quote, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect, type CSSProperties } from 'react'
import { CHAPTERS, storyProgress, type Chapter } from '@/domain/story'
import { AppIcon } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { useEngine } from '@/store/engineContext'
import { useUi } from '@/store/uiStore'
import { Button } from '@/components/ui/Button'

/** Medalhão do capítulo: o ícone na cor do capítulo. */
export function ChapterBadge({
  chapter,
  locked = false,
  size = 56,
  className,
  style,
}: {
  chapter: Chapter
  locked?: boolean
  size?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    <span
      className={cn('relative grid shrink-0 place-items-center rounded-full', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.44,
        background: locked
          ? 'var(--surface-2)'
          : `radial-gradient(circle at 30% 25%, color-mix(in oklab, ${chapter.hue} 55%, white), ${chapter.hue} 70%)`,
        boxShadow: locked ? 'inset 0 -3px 0 var(--surface-3)' : `inset 0 -4px 0 color-mix(in oklab, ${chapter.hue} 70%, black)`,
        ...style,
      }}
      aria-hidden
    >
      {locked ? (
        <Lock className="text-subtle" style={{ width: size * 0.36, height: size * 0.36 }} />
      ) : (
        <AppIcon name={chapter.icon} className="text-white" strokeWidth={2.2} />
      )}
    </span>
  )
}

/** Leitor de capítulos (global: abre da página da Jornada e da comemoração de nível). */
export function ChapterReader() {
  const n = useUi((s) => s.chapter)
  const open = useUi((s) => s.openChapter)
  const close = useUi((s) => s.closeChapter)
  const engine = useEngine()
  const markRead = useAppStore((s) => s.markChapterRead)
  const { unlocked } = storyProgress(engine.totalXp)
  const chapter = n !== null && n <= unlocked ? CHAPTERS[n - 1] : null

  useEffect(() => {
    if (chapter) markRead(chapter.n)
  }, [chapter, markRead])

  const isLastUnlocked = chapter ? chapter.n >= unlocked : true
  const nextLocked = chapter ? CHAPTERS[chapter.n] : undefined

  return (
    <Dialog.Root open={!!chapter} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[68] bg-black/60 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 z-[69] flex max-h-[94dvh] flex-col overflow-hidden rounded-t-3xl bg-surface text-fg shadow-pop outline-none animate-sheet-in data-[state=closed]:animate-fade-out sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[min(90dvh,820px)] sm:w-[calc(100%-2rem)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:animate-dialog-in sm:from-tap"
          aria-describedby={undefined}
        >
          {chapter ? (
            <div key={chapter.n} className="flex min-h-0 flex-1 flex-col">
              <header className="relative shrink-0 overflow-hidden px-6 pb-5 pt-7 text-center">
                <div
                  className="absolute inset-0 opacity-90"
                  style={{ background: `radial-gradient(120% 90% at 50% 0%, color-mix(in oklab, ${chapter.hue} 38%, transparent), transparent 72%)` }}
                  aria-hidden
                />
                <Dialog.Close asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="Fechar" className="absolute right-3 top-3">
                    <X className="size-4.5" />
                  </Button>
                </Dialog.Close>
                <ChapterBadge chapter={chapter} size={76} className="relative mx-auto animate-anticipate" />
                <p className="relative mt-4 animate-reveal text-xs font-bold uppercase tracking-[0.14em] text-muted" style={{ animationDelay: '220ms' }}>
                  Capítulo {chapter.n} · {chapter.place}
                </p>
                <Dialog.Title className="relative mt-1 animate-reveal text-2xl font-extrabold tracking-tight" style={{ animationDelay: '300ms' }}>
                  {chapter.title}
                </Dialog.Title>
              </header>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 pb-4 text-[15px] leading-relaxed sm:px-8">
                {chapter.paragraphs.map((p, i) => (
                  <p key={i} className="animate-reveal" style={{ animationDelay: `${420 + i * 260}ms` }}>
                    {p}
                  </p>
                ))}
                <figure
                  className="animate-reveal rounded-2xl border p-4"
                  style={{
                    animationDelay: `${420 + chapter.paragraphs.length * 260 + 120}ms`,
                    borderColor: `color-mix(in oklab, ${chapter.hue} 35%, transparent)`,
                    background: `color-mix(in oklab, ${chapter.hue} 9%, transparent)`,
                  }}
                >
                  <Quote className="mb-1 size-4" style={{ color: chapter.hue }} aria-hidden />
                  <blockquote className="text-[15px] font-semibold">{chapter.lesson}</blockquote>
                </figure>
                {isLastUnlocked && nextLocked ? (
                  <p className="pb-1 text-center text-[13px] text-muted">
                    O próximo capítulo chega no nível {nextLocked.level}. Continue cumprindo suas metas.
                  </p>
                ) : null}
                {!nextLocked ? <p className="pb-1 text-center text-[13px] font-semibold text-muted">Fim da jornada. Mas a chama continua.</p> : null}
              </div>

              <footer className="flex shrink-0 items-center gap-2 border-t border-border px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button variant="ghost" size="sm" disabled={chapter.n <= 1} onClick={() => open(chapter.n - 1)}>
                  <ChevronLeft className="size-4" aria-hidden /> Anterior
                </Button>
                <span className="flex-1 text-center text-xs font-semibold tabular-nums text-subtle">
                  {chapter.n} / {CHAPTERS.length}
                </span>
                {isLastUnlocked ? (
                  <Button size="sm" onClick={close}>
                    Voltar à rotina
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => open(chapter.n + 1)}>
                    Próximo <ChevronRight className="size-4" aria-hidden />
                  </Button>
                )}
              </footer>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
