import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import type { Fighter } from '@/types/fighter'
import { setFighterRecord } from '@/services/fighterService'

interface FighterRecordDialogProps {
  fighter: Fighter
  onClose: () => void
  /** Chamado depois de salvar, para a página recarregar o lutador. */
  onSaved: () => void
}

const FIELDS = [
  { key: 'wins', label: 'Vitórias' },
  { key: 'losses', label: 'Derrotas' },
  { key: 'draws', label: 'Empates' },
  { key: 'noContests', label: 'No Contests' },
] as const

type Draft = Record<(typeof FIELDS)[number]['key'], string>

export function FighterRecordDialog({ fighter, onClose, onSaved }: FighterRecordDialogProps) {
  const hasRecord = fighter.recordWins !== undefined
  const [draft, setDraft] = useState<Draft>({
    wins: String(fighter.recordWins ?? ''),
    losses: String(fighter.recordLosses ?? ''),
    draws: String(fighter.recordDraws ?? 0),
    noContests: String(fighter.recordNoContests ?? 0),
  })
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function save(record: Parameters<typeof setFighterRecord>[1]) {
    setIsSaving(true)
    setError(null)
    try {
      await setFighterRecord(fighter.id, record)
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o cartel.')
    } finally {
      setIsSaving(false)
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (draft.wins.trim() === '' || draft.losses.trim() === '') {
      setError('Informe ao menos as vitórias e as derrotas.')
      return
    }
    void save({
      wins: Number(draft.wins),
      losses: Number(draft.losses),
      draws: Number(draft.draws || 0),
      noContests: Number(draft.noContests || 0),
    })
  }

  return (
    <Modal title={`Cartel · ${fighter.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-arena-text-muted">
          Digite o cartel oficial do lutador (por exemplo 34-10-0). Ele aparece na página dele, ao lado do
          cartel calculado pelas apostas do app.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map(({ key, label }) => (
            <div key={key}>
              <label
                className="mb-1 block text-xs font-medium text-arena-text-muted"
                htmlFor={`record-${key}`}
              >
                {label}
              </label>
              <input
                id={`record-${key}`}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={draft[key]}
                onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))}
                className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm font-mono outline-none focus:border-arena-red"
              />
            </div>
          ))}
        </div>

        {error && <p className="text-xs text-arena-red">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-2">
          {hasRecord ? (
            <Button type="button" variant="ghost" disabled={isSaving} onClick={() => void save(null)}>
              Limpar cartel
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
