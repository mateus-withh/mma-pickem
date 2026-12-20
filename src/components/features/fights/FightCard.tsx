import { Pencil, Trash2, Crown, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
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

interface CornerProps {
  name: string
  photoUrl?: string
  odd: number
  state: 'won' | 'lost' | 'neutral'
  side: 'A' | 'B'
  /** Quando informado, a foto vira link para a página do lutador. */
  fighterId?: string
}

function Corner({ name, photoUrl, odd, state, side, fighterId }: CornerProps) {
  const card = (
    <div
      className={clsx(
        'relative mx-auto w-full min-w-0 max-w-[15rem] overflow-hidden rounded-md border bg-arena-surface-hover',
        state === 'won' ? 'border-arena-green' : 'border-arena-border',
        state === 'lost' && 'opacity-45 grayscale',
      )}
    >
      <FighterAvatar
        name={name}
        photoUrl={photoUrl}
        shape="portrait"
        className="w-full rounded-none border-0 bg-transparent text-6xl"
      />
      <div
        className={clsx(
          'absolute bottom-0 bg-arena-bg px-3 py-2',
          side === 'A' ? 'left-0 text-left' : 'right-0 text-right',
        )}
      >
        <p className="font-condensed text-2xl font-extrabold uppercase leading-none">{name}</p>
        <span className="font-mono text-sm font-semibold text-arena-gold">{formatAmericanOdd(odd)}</span>
      </div>
    </div>
  )

  if (!fighterId) return card
  return (
    <Link
      to={`/lutadores/${fighterId}`}
      className="block min-w-0 transition-transform hover:scale-[1.02]"
      aria-label={`Ver página de ${name}`}
    >
      {card}
    </Link>
  )
}

export function FightCard({ fight, winner = null, onEdit, onDelete }: FightCardProps) {
  const stateA = winner === 'FIGHTER_A' ? 'won' : winner === 'FIGHTER_B' ? 'lost' : 'neutral'
  const stateB = winner === 'FIGHTER_B' ? 'won' : winner === 'FIGHTER_A' ? 'lost' : 'neutral'

  return (
    <div className="rounded-md border border-arena-border bg-arena-surface p-5">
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
        <span className="font-mono text-xs uppercase tracking-wider text-arena-text-muted">
          {fight.weightClass} · {fight.rounds} rounds
        </span>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        <Corner
          name={fight.fighterAName}
          photoUrl={fight.fighterAPhotoUrl}
          odd={fight.oddFighterA}
          state={stateA}
          side="A"
          fighterId={fight.fighterAId}
        />
        <span className={'self-center font-condensed text-2xl font-extrabold text-arena-red'}>VS</span>
        <Corner
          name={fight.fighterBName}
          photoUrl={fight.fighterBPhotoUrl}
          odd={fight.oddFighterB}
          state={stateB}
          side="B"
          fighterId={fight.fighterBId}
        />
      </div>

      {(onEdit || onDelete) && (
        <div className="mt-4 flex justify-end gap-1 border-t border-arena-border pt-3">
          {onEdit && (
            <button
              onClick={onEdit}
              className="rounded-md p-1.5 text-arena-text-faint hover:bg-arena-surface-hover hover:text-arena-text"
              aria-label="Editar luta"
            >
              <Pencil size={15} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="rounded-md p-1.5 text-arena-text-faint hover:bg-arena-red/10 hover:text-arena-red"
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
