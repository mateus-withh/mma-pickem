import { useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { ChevronDown } from 'lucide-react'
import type { MmaEvent } from '@/types/event'
import type { Fight } from '@/types/fight'
import { formatEventDate } from '@/utils/eventDate'
import { formatAmericanOdd } from '@/utils/odds'

interface MainEventHeroProps {
  event: MmaEvent
  fight: Fight
  /** Quando a luta já tem resultado: quem venceu. */
  winner?: 'FIGHTER_A' | 'FIGHTER_B' | null
  /** Id do elemento da lista de lutas, para onde o botão rola. */
  scrollToId: string
}

const PARTICLES = new Set([
  'de',
  'da',
  'do',
  'dos',
  'das',
  'du',
  'van',
  'von',
  'der',
  'le',
  'la',
  'di',
  'del',
])

/** Sobrenome para o título grande (ex: "Charles Oliveira" -> "OLIVEIRA", "Alex Da Silva" -> "DA SILVA"). */
export function titleName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].toUpperCase()
  const last = parts[parts.length - 1]
  const before = parts[parts.length - 2]
  return (PARTICLES.has(before.toLowerCase()) ? `${before} ${last}` : last).toUpperCase()
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function HeroPhoto({
  name,
  url,
  odd,
  side,
  dimmed,
}: {
  name: string
  url?: string
  odd: number
  side: 'left' | 'right'
  dimmed: boolean
}) {
  const [failed, setFailed] = useState(false)
  const showPhoto = Boolean(url) && !failed

  return (
    <div
      className={clsx(
        'absolute inset-0 bg-arena-surface-hover',
        side === 'left'
          ? '[clip-path:polygon(0_0,100%_0,86%_100%,0_100%)]'
          : '[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]',
        dimmed && 'opacity-40 grayscale',
      )}
    >
      {showPhoto ? (
        <img
          src={url}
          alt={name}
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-[50%_15%]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-condensed text-[10rem] font-extrabold leading-none text-arena-text/10">
          {initials(name)}
        </div>
      )}
      <div
        className={clsx(
          'absolute bottom-0 bg-arena-bg px-4 py-3',
          side === 'left' ? 'left-0 text-left' : 'right-0 text-right',
        )}
      >
        <p className="font-condensed text-3xl font-extrabold uppercase leading-none sm:text-5xl">
          {titleName(name)}
        </p>
        <p className="mt-1 font-mono text-sm font-semibold text-arena-gold">{formatAmericanOdd(odd)}</p>
      </div>
    </div>
  )
}

/** Envolve a foto num link para a página do lutador, quando ele está cadastrado. */
function LinkIf({ id, children }: { id?: string; children: React.ReactNode }) {
  if (!id) return <div className="h-full">{children}</div>
  return (
    <Link to={`/lutadores/${id}`} className="block h-full">
      {children}
    </Link>
  )
}

/** Destaque do evento: o Main Event ocupa o topo da página, com as fotos dos dois lutadores em cortes diagonais. */
export function MainEventHero({ event, fight, winner = null, scrollToId }: MainEventHeroProps) {
  const winnerName =
    winner === 'FIGHTER_A' ? fight.fighterAName : winner === 'FIGHTER_B' ? fight.fighterBName : null

  return (
    <section className="border-t-2 border-arena-text">
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
        <span>{fight.isTitleFight ? 'Luta pelo cinturão' : 'Main Event'}</span>
        <span>{event.name}</span>
      </div>

      <div className="relative flex h-[380px] sm:h-[480px] lg:h-[560px]">
        <div className="relative min-w-0 flex-1">
          <LinkIf id={fight.fighterAId}>
            <HeroPhoto
              name={fight.fighterAName}
              url={fight.fighterAPhotoUrl}
              odd={fight.oddFighterA}
              side="left"
              dimmed={winner === 'FIGHTER_B'}
            />
          </LinkIf>
        </div>
        <div className="relative -ml-[6%] min-w-0 flex-1">
          <LinkIf id={fight.fighterBId}>
            <HeroPhoto
              name={fight.fighterBName}
              url={fight.fighterBPhotoUrl}
              odd={fight.oddFighterB}
              side="right"
              dimmed={winner === 'FIGHTER_A'}
            />
          </LinkIf>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pt-4">
        <div>
          <h1 className="font-condensed text-[clamp(44px,7vw,96px)] font-extrabold uppercase leading-[0.88] tracking-tight">
            {titleName(fight.fighterAName)} <span className="text-arena-red">x</span>{' '}
            {titleName(fight.fighterBName)}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs uppercase tracking-wider text-arena-text-muted">
            <span>{formatEventDate(event.date, 'long')}</span>
            {(event.arena || event.location) && (
              <span>{[event.arena, event.location].filter(Boolean).join(' · ')}</span>
            )}
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          {winnerName && (
            <p className="font-mono text-xs uppercase tracking-widest text-arena-green">
              Vencedor: {winnerName}
            </p>
          )}
          <button
            type="button"
            onClick={() => document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex items-center gap-2 border-b border-arena-text pb-0.5 text-base font-medium transition-colors hover:border-arena-red hover:text-arena-red"
          >
            Card completo <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}
