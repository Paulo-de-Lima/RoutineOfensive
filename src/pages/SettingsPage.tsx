import { Download, FlaskConical, Monitor, Moon, Pencil, Plus, Sun, Trash2, Upload } from 'lucide-react'
import { RadioGroup } from 'radix-ui'
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { buildDemoData } from '@/domain/demo'
import { COLOR_KEYS, COLOR_LABEL, colorVar } from '@/domain/goals'
import { BACKUP_APP_ID, parseBackup, type BackupFile } from '@/domain/sanitize'
import type { Area, ColorKey, StreakRule } from '@/domain/types'
import { todayKey } from '@/lib/date'
import { cn, downloadFile, firstGrapheme } from '@/lib/utils'
import { getAppData, useAppStore } from '@/store/appStore'
import { useFx } from '@/store/fxStore'
import { Button } from '@/components/ui/Button'
import { Input, Label, Segmented, Switch } from '@/components/ui/controls'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'

const STREAK_RULES: { value: StreakRule; title: string; text: string }[] = [
  { value: 'any', title: 'Qualquer progresso', text: 'Registrou algo no dia, a ofensiva continua. Recomendado para criar o hábito.' },
  { value: 'half', title: 'Metade das metas', text: 'O dia só conta com pelo menos 50% de progresso nas metas diárias.' },
  { value: 'all', title: 'Todas as metas', text: 'Modo hardcore: só dias perfeitos mantêm a ofensiva.' },
]

export default function SettingsPage() {
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const [name, setName] = useState(settings.name)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Ajustes</h1>
        <p className="mt-0.5 text-sm text-muted">Deixe o app do seu jeito.</p>
      </header>

      <Card title="Perfil">
        <Label htmlFor="settings-name">Seu nome</Label>
        <Input
          id="settings-name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => updateSettings({ name: name.trim() })}
          placeholder="Como quer ser chamado(a)"
          className="max-w-sm"
        />
      </Card>

      <Card title="Aparência">
        <Row title="Tema" text="Siga o sistema ou escolha um tema fixo." wrap>
          <Segmented
            ariaLabel="Tema"
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
            options={[
              { value: 'light', label: 'Claro', icon: <Sun /> },
              { value: 'dark', label: 'Escuro', icon: <Moon /> },
              { value: 'system', label: 'Sistema', icon: <Monitor /> },
            ]}
          />
        </Row>
      </Card>

      <Card title="Rotina e ofensiva">
        <Row title="A semana começa no" text="Usado nas metas semanais e nos resumos." wrap>
          <Segmented
            ariaLabel="Início da semana"
            value={String(settings.weekStartsOn)}
            onChange={(v) => updateSettings({ weekStartsOn: v === '0' ? 0 : 1 })}
            options={[
              { value: '1', label: 'Segunda' },
              { value: '0', label: 'Domingo' },
            ]}
          />
        </Row>
        <div className="mt-5">
          <p className="text-sm font-semibold" id="streak-rule-label">
            O que mantém a ofensiva num dia com metas
          </p>
          <p className="mt-0.5 text-[13px] text-muted">Dias sem metas agendadas e dias de folga nunca quebram a ofensiva.</p>
          <RadioGroup.Root
            value={settings.streakRule}
            onValueChange={(v) => updateSettings({ streakRule: v as StreakRule })}
            aria-labelledby="streak-rule-label"
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            {STREAK_RULES.map((r) => (
              <RadioGroup.Item
                key={r.value}
                value={r.value}
                className={cn(
                  'rounded-xl border border-border p-3 text-left transition-colors hover:bg-surface-2',
                  'data-[state=checked]:border-[color-mix(in_oklab,var(--brand)_60%,transparent)] data-[state=checked]:bg-[color-mix(in_oklab,var(--brand)_7%,var(--surface))]',
                )}
              >
                <span className="block text-sm font-semibold">{r.title}</span>
                <span className="mt-1 block text-xs leading-snug text-muted">{r.text}</span>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        </div>
      </Card>

      <Card title="Sons e vibração">
        <Row title="Efeitos sonoros" text="Sons curtos ao concluir metas e subir de nível.">
          <Switch checked={settings.sound} onCheckedChange={(sound) => updateSettings({ sound })} aria-label="Efeitos sonoros" />
        </Row>
        <div className="my-4 h-px bg-border" />
        <Row title="Vibração" text="Pequeno retorno tátil no celular (quando suportado).">
          <Switch checked={settings.haptics} onCheckedChange={(haptics) => updateSettings({ haptics })} aria-label="Vibração" />
        </Row>
      </Card>

      <AreasCard />
      <DataCard />

      <p className="pb-4 text-center text-xs text-subtle">
        Rotina Ofensiva · seus dados ficam salvos somente neste navegador. Use o backup para levar para outro aparelho.
      </p>
    </div>
  )
}

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card p-4 sm:p-5" aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Linha de ajuste. `wrap`: controles largos (segmentados) descem para baixo do texto em telas estreitas. */
function Row({ title, text, children, wrap = false }: { title: string; text?: string; children: ReactNode; wrap?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-x-4 gap-y-3', wrap && 'flex-wrap')}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {text ? <p className="mt-0.5 text-[13px] text-muted">{text}</p> : null}
      </div>
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function AreasCard() {
  const areas = useAppStore((s) => s.areas)
  const goals = useAppStore((s) => s.goals)
  const deleteArea = useAppStore((s) => s.deleteArea)
  const [editing, setEditing] = useState<Area | 'new' | null>(null)
  const [removing, setRemoving] = useState<Area | null>(null)
  return (
    <Card
      title="Áreas da vida"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden /> Nova área
        </Button>
      }
    >
      <p className="-mt-2 mb-3 text-[13px] text-muted">Agrupe metas e tarefas para ver o equilíbrio entre as áreas nos resumos.</p>
      {areas.length ? (
        <ul className="divide-y divide-border">
          {areas.map((a) => {
            const count = goals.filter((g) => g.areaId === a.id).length
            return (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <span className="tint grid size-9 place-items-center rounded-xl text-lg" style={{ ['--c' as string]: colorVar(a.color) }} aria-hidden>
                  {a.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{a.name}</span>
                  <span className="block text-xs text-muted">
                    {count} {count === 1 ? 'meta' : 'metas'}
                  </span>
                </span>
                <Button variant="ghost" size="icon-sm" aria-label={`Editar ${a.name}`} onClick={() => setEditing(a)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${a.name}`} onClick={() => setRemoving(a)}>
                  <Trash2 className="size-4" />
                </Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nenhuma área criada.</p>
      )}
      <Modal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title={editing === 'new' ? 'Nova área' : 'Editar área'} size="sm">
        {editing ? <AreaForm key={editing === 'new' ? 'new' : editing.id} area={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
      </Modal>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        tone="danger"
        title={`Excluir “${removing?.name ?? ''}”?`}
        description="As metas e tarefas desta área continuam existindo, apenas ficam sem área."
        confirmLabel="Excluir área"
        onConfirm={() => removing && deleteArea(removing.id)}
      />
    </Card>
  )
}

function AreaForm({ area, onClose }: { area: Area | null; onClose: () => void }) {
  const addArea = useAppStore((s) => s.addArea)
  const updateArea = useAppStore((s) => s.updateArea)
  const [name, setName] = useState(area?.name ?? '')
  const [icon, setIcon] = useState(area?.icon ?? '✨')
  const [color, setColor] = useState<ColorKey>(area?.color ?? 'violet')
  const save = () => {
    if (!name.trim()) return
    const data = { name: name.trim(), icon: firstGrapheme(icon) || '✨', color }
    if (area) updateArea(area.id, data)
    else addArea(data)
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
      <div className="flex gap-3">
        <div>
          <Label htmlFor="area-icon">Emoji</Label>
          <Input id="area-icon" value={icon} onChange={(e) => setIcon(e.target.value)} className="w-16 text-center text-lg" maxLength={8} />
        </div>
        <div className="flex-1">
          <Label htmlFor="area-name">Nome</Label>
          <Input id="area-name" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Relacionamentos" />
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-[13px] font-semibold" id="area-color">
          Cor
        </span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="area-color">
          {COLOR_KEYS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={COLOR_LABEL[c]}
              onClick={() => setColor(c)}
              className={cn('size-8 rounded-full ring-offset-2 ring-offset-surface', color === c && 'ring-2 ring-fg')}
              style={{ backgroundColor: colorVar(c) }}
            />
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!name.trim()}>
          Salvar
        </Button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */

function DataCard() {
  const replaceData = useAppStore((s) => s.replaceData)
  const resetAll = useAppStore((s) => s.resetAll)
  const name = useAppStore((s) => s.settings.name)
  const toast = useFx((s) => s.toast)
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'demo' | 'reset' | null>(null)

  const exportData = () => {
    const file: BackupFile = { app: BACKUP_APP_ID, version: 1, exportedAt: new Date().toISOString(), data: getAppData() }
    downloadFile(`rotina-ofensiva-backup-${todayKey()}.json`, JSON.stringify(file, null, 2))
    toast({ title: 'Backup exportado', description: 'Guarde o arquivo num lugar seguro.', icon: '💾', tone: 'success' })
  }

  const importData = async (file: File) => {
    try {
      const data = parseBackup(await file.text())
      replaceData(data)
      toast({ title: 'Backup importado', description: `${data.goals.length} metas e ${data.tasks.length} tarefas restauradas.`, icon: '✅', tone: 'success' })
    } catch (e) {
      toast({ title: 'Não foi possível importar', description: e instanceof Error ? e.message : 'Arquivo inválido.', icon: '⚠️', tone: 'danger' })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <Card title="Dados e backup">
      <p className="-mt-2 mb-4 text-[13px] text-muted">
        Tudo fica salvo no seu navegador, sem conta e sem servidor. Exporte um backup de vez em quando — e importe para usar em outro aparelho.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" className="justify-start" onClick={exportData}>
          <Download className="size-4" aria-hidden /> Exportar backup (.json)
        </Button>
        <Button variant="outline" className="justify-start" onClick={() => fileRef.current?.click()}>
          <Upload className="size-4" aria-hidden /> Importar backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void importData(file)
          }}
        />
        <Button variant="outline" className="justify-start" onClick={() => setConfirm('demo')}>
          <FlaskConical className="size-4" aria-hidden /> Carregar dados de exemplo
        </Button>
        <Button variant="outline" className="justify-start text-danger-text hover:text-danger-text" onClick={() => setConfirm('reset')}>
          <Trash2 className="size-4" aria-hidden /> Apagar todos os dados
        </Button>
      </div>
      <ConfirmDialog
        open={confirm === 'demo'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Carregar dados de exemplo?"
        description="Isso substitui seus dados atuais por 8 semanas de histórico fictício, ótimo para explorar os resumos. Exporte um backup antes se quiser guardar o que tem."
        confirmLabel="Carregar exemplo"
        tone="danger"
        onConfirm={() => {
          replaceData(buildDemoData(todayKey(), name))
          toast({ title: 'Dados de exemplo carregados', description: 'Explore os resumos e as conquistas!', icon: '🧪' })
        }}
      />
      <ConfirmDialog
        open={confirm === 'reset'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Apagar todos os dados?"
        description="Metas, histórico, tarefas, XP e conquistas serão removidos deste navegador. Essa ação não pode ser desfeita."
        confirmLabel="Apagar tudo"
        tone="danger"
        onConfirm={() => {
          // volta para o início antes: depois do onboarding o app abre em "Hoje"
          navigate('/', { replace: true })
          resetAll()
          toast({ title: 'Tudo limpo', description: 'Um novo começo!', icon: '🧹' })
        }}
      />
    </Card>
  )
}
