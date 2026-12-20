import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { StarRating } from './StarRating'
import { deleteRating, saveRating } from '@/services/fighterRatingService'
import { RATING_ATTRIBUTES, type FighterRating, type RatingValues } from '@/types/fighterRating'

interface FighterRatingDialogProps {
  fighterName: string
  /** Contra quem foi a luta (só para o título). */
  opponentName: string
  fightId: string
  fighterId: string
  profileId: string
  /** Avaliação que este perfil já fez (para editar). */
  existing?: FighterRating
  onClose: () => void
  onSaved: () => void
}

export function FighterRatingDialog({
  fighterName,
  opponentName,
  fightId,
  fighterId,
  profileId,
  existing,
  onClose,
  onSaved,
}: FighterRatingDialogProps) {
  const [values, setValues] = useState<RatingValues>(() => {
    const initial: RatingValues = {}
    for (const { key } of RATING_ATTRIBUTES) {
      const current = existing?.[key]
      if (current !== undefined) initial[key] = current
    }
    return initial
  })
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const ratedCount = Object.values(values).filter((v) => v !== undefined).length

  async function run(action: () => Promise<void>) {
    setIsSaving(true)
    setError(null)
    try {
      await action()
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a avaliação.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal title={`Avaliar ${fighterName}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-arena-text-muted">
          Como {fighterName} se saiu contra {opponentName}? Dê de 1 a 5 estrelas. Pule o que não apareceu na
          luta: só o que você avaliar entra na média.
        </p>

        <div className="space-y-2">
          {RATING_ATTRIBUTES.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between rounded-lg bg-arena-bg/60 px-3 py-2">
              <span className="text-sm">{label}</span>
              <StarRating
                label={label}
                value={values[key]}
                onChange={(next) =>
                  setValues((current) => {
                    const updated = { ...current }
                    if (next === undefined) delete updated[key]
                    else updated[key] = next
                    return updated
                  })
                }
              />
            </div>
          ))}
        </div>

        {error && <p className="text-xs text-arena-red">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-2">
          {existing ? (
            <Button
              type="button"
              variant="ghost"
              disabled={isSaving}
              onClick={() => void run(() => deleteRating(existing.id))}
            >
              Remover avaliação
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isSaving || ratedCount === 0}
              onClick={() => void run(() => saveRating({ fightId, fighterId, profileId, values }))}
            >
              {isSaving ? 'Salvando...' : 'Salvar avaliação'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
