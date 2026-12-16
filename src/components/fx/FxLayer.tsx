import { BookOpen, Crown, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect } from 'react'
import { cn } from '@/lib/utils'
import { useFx, type ToastItem } from '@/store/fxStore'
import { Button } from '@/components/ui/Button'
import { ChapterBadge, ChapterReader } from '@/components/story/ChapterReader'
import { CHAPTERS } from '@/domain/story'
import { useUi } from '@/store/uiStore'
import { AppIcon } from '@/lib/icons'

/** Camada global de efeitos: XP flutuante, toasts e janela de subida de nível. */
export function FxLayer() {
  return (
    <>
      <Floats />
      <Toasts />
      <LevelUpDialog />
      <ChapterReader />
    </>
  )
}

function Floats() {
  const floats = useFx((s) => s.floats)
  const remove = useFx((s) => s.removeFloat)
  return (
    <div className="pointer-events-none fixed inset-0 z-[70]" aria-hidden>
      {floats.map((f) => (
        <span
          key={f.id}
          onAnimationEnd={() => remove(f.id)}
          className={cn(
            'absolute animate-float-up whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-extrabold shadow-pop',
            f.tone === 'xp' && 'bg-xp-strong text-white',
            f.tone === 'coin' && 'bg-coin text-[#1a1306]',
            f.tone === 'neutral' && 'bg-surface-3 text-fg',
          )}
          style={{ left: f.x, top: f.y }}
        >
          {f.text}
        </span>
      ))}
    </div>
  )
}

const TOAST_ACCENT: Record<ToastItem['tone'], string> = {
  default: 'var(--fg-subtle)',
  success: 'var(--success)',
  achievement: 'var(--coin)',
  level: 'var(--xp)',
  streak: 'var(--brand)',
  danger: 'var(--danger)',
}

function Toasts() {
  const toasts = useFx((s) => s.toasts)
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[65] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  )
}

function Toast({ toast }: { toast: ToastItem }) {
  const dismiss = useFx((s) => s.dismissToast)
  useEffect(() => {
    const id = setTimeout(() => dismiss(toast.id), toast.duration)
    return () => clearTimeout(id)
  }, [toast.id, toast.duration, dismiss])

  return (
    <div className="press pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-2xl border border-border bg-surface p-3 pr-2 shadow-pop">
      <div
        className="grid size-9 shrink-0 place-items-center rounded-xl text-lg tint"
        style={{ ['--c' as string]: TOAST_ACCENT[toast.tone] }}
        aria-hidden
      >
        <AppIcon name={toast.icon} fallback="done" className="size-[18px]" />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-bold leading-snug">{toast.title}</p>
        {toast.description ? <p className="mt-0.5 text-[13px] leading-snug text-muted">{toast.description}</p> : null}
        {toast.action ? (
          <button
            className="mt-1.5 text-[13px] font-bold text-brand-text hover:underline"
            onClick={() => {
              toast.action?.onClick()
              dismiss(toast.id)
            }}
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      <button
        onClick={() => dismiss(toast.id)}
        className="grid size-7 shrink-0 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-fg"
        aria-label="Fechar aviso"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

function LevelUpDialog() {
  const info = useFx((s) => s.levelUp)
  const close = useFx((s) => s.closeLevelUp)
  const openChapter = useUi((s) => s.openChapter)
  const chapter = info?.chapter ? CHAPTERS[info.chapter - 1] : null
  return (
    <Dialog.Root open={!!info} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[66] bg-black/60 data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[67] w-[calc(100%-2.5rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 animate-dialog-in from-tap overflow-hidden rounded-3xl bg-surface text-center shadow-pop outline-none">
          <div className="relative px-6 pb-6 pt-8">
            <div
              className="absolute inset-x-0 top-0 h-36 opacity-90"
              style={{ background: 'radial-gradient(120% 100% at 50% 0%, color-mix(in oklab, var(--xp) 32%, transparent), transparent 70%)' }}
              aria-hidden
            />
            <div className="relative mx-auto grid size-24 animate-anticipate place-items-center rounded-full bg-xp-strong text-white shadow-pop">
              <div className="text-center leading-none">
                <Crown className="mx-auto mb-1 size-5 opacity-90" aria-hidden />
                <span className="text-3xl font-extrabold">{info?.level}</span>
              </div>
            </div>
            <Dialog.Title className="relative mt-5 text-2xl font-extrabold tracking-tight">Subiu de nível!</Dialog.Title>
            <Dialog.Description className="relative mt-1.5 text-sm text-muted">
              Agora você está no nível {info?.level} — <span className="font-semibold text-fg">{info?.title}</span>. Cada dia
              conta: continue empilhando vitórias.
            </Dialog.Description>
            {chapter ? (
              <div
                className="relative mt-5 flex animate-reveal items-center gap-3 rounded-2xl border p-3 text-left"
                style={{ animationDelay: '650ms', borderColor: `color-mix(in oklab, ${chapter.hue} 40%, transparent)`, background: `color-mix(in oklab, ${chapter.hue} 10%, transparent)` }}
              >
                <ChapterBadge chapter={chapter} size={48} className="animate-anticipate" style={{ animationDelay: '750ms' }} />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Novo capítulo da Jornada</p>
                  <p className="truncate font-bold">{chapter.title}</p>
                </div>
              </div>
            ) : null}
            {chapter ? (
              <div className="relative mt-5 flex gap-2">
                <Button className="flex-1" size="lg" variant="outline" onClick={close}>
                  Depois
                </Button>
                <Button
                  className="flex-1"
                  size="lg"
                  onClick={() => {
                    close()
                    openChapter(chapter.n)
                  }}
                >
                  <BookOpen className="size-4" aria-hidden /> Ler agora
                </Button>
              </div>
            ) : (
              <Button className="relative mt-6 w-full" size="lg" onClick={close}>
                Bora continuar
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
