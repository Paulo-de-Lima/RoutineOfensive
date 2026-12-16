import { ArrowLeft, ArrowRight, Check, ChartColumn, Coins, Flame, Gift, Shield, SlidersHorizontal, Zap } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { GOAL_TEMPLATES } from '@/domain/defaults'
import { buildDemoData } from '@/domain/demo'
import { todayKey } from '@/lib/date'
import { celebrate, sfx } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/appStore'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/controls'
import { LogoMark } from '@/components/layout/Logo'

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>(['water', 'gym', 'read'])
  const completeOnboarding = useAppStore((s) => s.completeOnboarding)
  const replaceData = useAppStore((s) => s.replaceData)

  const finish = () => {
    const inputs = GOAL_TEMPLATES.filter((t) => picked.includes(t.key)).map((t) => t.input)
    completeOnboarding(name, inputs)
    sfx.fanfare()
    celebrate('small')
  }

  const loadDemo = () => replaceData(buildDemoData(todayKey(), name.trim()))

  const toggle = (key: string) => setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]))

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-6 sm:pt-10">
        <span className="inline-flex items-center gap-2.5">
          <LogoMark size={34} />
          <span className="text-base font-extrabold tracking-tight">
            Rotina <span className="text-brand-text">Ofensiva</span>
          </span>
        </span>
        <ol className="flex gap-1.5" aria-label={`Passo ${step + 1} de 3`}>
          {[0, 1, 2].map((i) => (
            <li key={i} className={cn('h-1.5 rounded-full transition-all', i === step ? 'w-6 bg-brand' : 'w-1.5 bg-surface-3')} />
          ))}
        </ol>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-8 pt-8 sm:pt-12">
        {step === 0 ? (
          <section className="flex-1 animate-fade-in">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Sua rotina,
              <br />
              no modo <span className="text-brand-text">ofensiva</span>.
            </h1>
            <p className="mt-3 max-w-lg text-[15px] text-muted">
              Defina metas do seu jeito, marque o que conseguiu fazer e acompanhe resumos do dia e da semana. Cada vitória rende XP — e a sua
              sequência de dias não pode apagar.
            </p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-3">
              <Feature icon={<SlidersHorizontal />} title="Metas flexíveis" text="Sim/não, quantidade, tempo ou checklist — por dia ou por semana." />
              <Feature icon={<Zap />} title="XP e níveis" text="Progresso parcial também conta. Suba de nível sendo constante." />
              <Feature icon={<ChartColumn />} title="Resumos" text="Veja o que funcionou na semana e onde ajustar." />
            </ul>
            <div className="mt-8 max-w-sm">
              <Label htmlFor="onb-name">Como podemos te chamar?</Label>
              <Input
                id="onb-name"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome ou apelido"
                autoComplete="given-name"
                onKeyDown={(e) => e.key === 'Enter' && setStep(1)}
              />
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="flex-1 animate-fade-in">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Escolha algumas metas para começar</h1>
            <p className="mt-2 text-[15px] text-muted">Comece pequeno — 3 a 5 metas é um ótimo ponto de partida. Dá para editar tudo depois.</p>
            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {GOAL_TEMPLATES.map((t) => {
                const on = picked.includes(t.key)
                return (
                  <button
                    key={t.key}
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(t.key)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border bg-surface p-3 text-left transition-colors',
                      on ? 'border-[color-mix(in_oklab,var(--brand)_60%,transparent)] bg-[color-mix(in_oklab,var(--brand)_6%,var(--surface))]' : 'border-border hover:bg-surface-2',
                    )}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-2xl" aria-hidden>
                      {t.input.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t.input.title}</span>
                      <span className="block text-xs text-muted">{t.hint}</span>
                    </span>
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
                        on ? 'border-transparent bg-success text-white' : 'border-border-strong',
                      )}
                      aria-hidden
                    >
                      {on ? <Check className="size-3.5" strokeWidth={3.5} /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="flex-1 animate-fade-in">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Como o jogo funciona</h1>
            <p className="mt-2 text-[15px] text-muted">Simples de entender, difícil de largar.</p>
            <ul className="mt-6 grid gap-3">
              <Rule icon={<Zap />} color="var(--xp)" title="XP e níveis" text="Concluir metas rende XP conforme o esforço. Progresso parcial rende metade; superar o alvo dá bônus. Dia perfeito: +25 XP." />
              <Rule icon={<Flame />} color="var(--brand)" title="Ofensiva" text="Cada dia em que você registra progresso aumenta sua sequência. Dias sem metas agendadas e dias de folga não quebram nada." />
              <Rule icon={<Shield />} color="var(--cat-blue)" title="Escudos" text="A cada 7 dias de ofensiva você ganha um escudo, que salva automaticamente um dia perdido." />
              <Rule icon={<Coins />} color="var(--coin)" title="Moedas e recompensas" text="Todo XP vira moeda. Troque por recompensas que você mesmo define — aquele episódio de série nunca foi tão merecido." />
            </ul>
          </section>
        ) : null}

        <footer className="mt-10 flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="size-4" aria-hidden /> Voltar
            </Button>
          ) : (
            <button onClick={loadDemo} className="text-left text-[13px] font-semibold text-muted underline-offset-4 hover:text-fg hover:underline">
              Explorar com dados de exemplo
            </button>
          )}
          {step < 2 ? (
            <Button size="lg" onClick={() => setStep((s) => s + 1)}>
              Continuar <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <Button size="lg" onClick={finish}>
              <Gift className="size-4" aria-hidden /> Começar {picked.length ? `com ${picked.length} ${picked.length === 1 ? 'meta' : 'metas'}` : 'do zero'}
            </Button>
          )}
        </footer>
      </main>
    </div>
  )
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="card p-4">
      <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-fg [&_svg]:size-[18px]" aria-hidden>
        {icon}
      </span>
      <p className="mt-3 text-sm font-bold">{title}</p>
      <p className="mt-1 text-[13px] text-muted">{text}</p>
    </li>
  )
}

function Rule({ icon, color, title, text }: { icon: ReactNode; color: string; title: string; text: string }) {
  return (
    <li className="card flex gap-4 p-4">
      <span className="tint grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5" style={{ ['--c' as string]: color, color }} aria-hidden>
        {icon}
      </span>
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className="mt-0.5 block text-[13px] text-muted">{text}</span>
      </span>
    </li>
  )
}
