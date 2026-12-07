import { Pencil, Trash2, Crown, Star } from 'lucide-react'
import clsx from 'clsx'
import type { Fight } from '@/types/fight'
import { Badge } from '@/components/ui/Badge'
import { formatAmericanOdd } from '@/utils/odds'
import { FighterAvatar } from './FighterAvatar'

interface FightCardProps {
  fight: Fight
  /** Quando a luta já tem resultado: quem venceu (o outro lutador fica apagado). Empate/sem resultado: omitir. */
  winner?: 'FIGHTER_A' | 'FIGHTER_B' | null
  /** Sem esta função (ou sem onDelete) o botão correspondente não aparece — usado para quem não é admin. */
  onEdit?: () => void
  onDelete?: () => void
}

const PHOTO_SIZE = 112

interface CornerProps {
  name: string
  photoUrl?: string
  odd: number
  state: 'won' | 'lost' | 'neutral'
}

function Corner({ name, photoUrl, odd, state }: CornerProps) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 text-center">
      <FighterAvatar
        name={name}
        photoUrl={photoUrl}
        size={PHOTO_SIZE}
        className={clsx(
          'border-2 border-arena-border shadow-lg',
          state === 'won' && 'border-arena-green shadow-arena-green/20',
          state === 'lost' && 'opacity-40 grayscale',
        )}
      />
      <div className="min-w-0">
        <p className="text-base font-extrabold leading-tight sm:text-lg">{name}</p>
        <span className="mt-1.5 inline-block rounded-full bg-arena-blue/10 px-2.5 py-0.5 font-mono text-sm font-semibold text-arena-blue">
          {formatAmericanOdd(odd)}
        </span>
      </div>
    </div>
  )
}

export function FightCard({ fight, winner = null, onEdit, onDelete }: FightCardProps) {
  const stateA = winner === 'FIGHTER_A' ? 'won' : winner === 'FIGHTER_B' ? 'lost' : 'neutral'
  const stateB = winner === 'FIGHTER_B' ? 'won' : winner === 'FIGHTER_A' ? 'lost' : 'neutral'

  return (
    <div className="rounded-2xl border border-arena-border bg-arena-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        {fight.isMainEvent && (
          <Badge tone="red">
            <Crown size={11} className="mr-1 inline" /> Main Event
          </Badge>
        )}
        {fight.isCoMainEvent && (
          <Badge tone="gold">
            <Star size={11} className="mr-1 inline" /> Co-Main
          </Badge>
        )}
        {fight.isTitleFight && <Badge tone="gold">Vale cinturão</Badge>}
        <span className="text-xs text-arena-text-faint">{fight.weightClass}</span>
        <span className="text-xs text-arena-text-faint">· {fight.rounds} rounds</span>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        <Corner
          name={fight.fighterAName}
          photoUrl={fight.fighterAPhotoUrl}
          odd={fight.oddFighterA}
          state={stateA}
        />
        <span className="mt-12 rounded-full bg-arena-surface-hover px-2.5 py-1 text-xs font-extrabold text-arena-text-faint">
          VS
        </span>
        <Corner
          name={fight.fighterBName}
          photoUrl={fight.fighterBPhotoUrl}
          odd={fight.oddFighterB}
          state={stateB}
        />
      </div>

      {(onEdit || onDelete) && (
        <div className="mt-4 flex justify-end gap-1 border-t border-arena-border pt-3">
          {onEdit && (
            <button
              onClick={onEdit}
              className="rounded-lg p-1.5 text-arena-text-faint hover:bg-arena-surface-hover hover:text-arena-text"
              aria-label="Editar luta"
            >
              <Pencil size={15} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="rounded-lg p-1.5 text-arena-text-faint hover:bg-arena-red/10 hover:text-arena-red"
              aria-label="Excluir luta"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
