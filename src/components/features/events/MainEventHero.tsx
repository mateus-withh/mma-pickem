import { useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { Calendar, ChevronDown, MapPin } from 'lucide-react'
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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function HeroPhoto({
  name,
  url,
  side,
  dimmed,
}: {
  name: string
  url?: string
  side: 'left' | 'right'
  dimmed: boolean
}) {
  const [failed, setFailed] = useState(false)
  const showPhoto = Boolean(url) && !failed

  return (
    <div
      className={clsx(
        'relative h-full overflow-hidden',
        // some suavemente na direção do centro, para as duas fotos se encontrarem
        side === 'left'
          ? '[mask-image:linear-gradient(to_right,black_55%,transparent)]'
          : '[mask-image:linear-gradient(to_left,black_55%,transparent)]',
        dimmed && 'opacity-40 grayscale',
      )}
    >
      {showPhoto ? (
        <img
          src={url}
          alt={name}
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          className={clsx(
            'h-full w-full object-cover',
            side === 'left' ? 'object-[50%_15%]' : 'object-[50%_15%]',
          )}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-7xl font-black text-white/15 sm:text-9xl">
          {initials(name)}
        </div>
      )}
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

/** Destaque do evento: o Main Event ocupa o topo da página, com as fotos dos dois lutadores lado a lado. */
export function MainEventHero({ event, fight, winner = null, scrollToId }: MainEventHeroProps) {
  const winnerName =
    winner === 'FIGHTER_A' ? fight.fighterAName : winner === 'FIGHTER_B' ? fight.fighterBName : null

  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-arena-border bg-arena-bg">
      {/* brilho de cada canto: vermelho (A) e azul (B) */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_0%_30%,var(--color-arena-red)_0%,transparent_70%),radial-gradient(60%_80%_at_100%_30%,var(--color-arena-blue)_0%,transparent_70%)] opacity-30" />

      <div className="grid h-[460px] grid-cols-2 sm:h-[540px] lg:h-[600px]">
        <LinkIf id={fight.fighterAId}>
          <HeroPhoto
            name={fight.fighterAName}
            url={fight.fighterAPhotoUrl}
            side="left"
            dimmed={winner === 'FIGHTER_B'}
          />
        </LinkIf>
        <LinkIf id={fight.fighterBId}>
          <HeroPhoto
            name={fight.fighterBName}
            url={fight.fighterBPhotoUrl}
            side="right"
            dimmed={winner === 'FIGHTER_A'}
          />
        </LinkIf>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center bg-gradient-to-t from-arena-bg via-arena-bg/85 to-transparent px-4 pb-8 pt-40 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-arena-text-muted sm:text-sm">
          {event.name}
        </p>

        <h1 className="mt-2 text-4xl font-black uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl">
          {titleName(fight.fighterAName)} <span className="text-arena-red">x</span>{' '}
          {titleName(fight.fighterBName)}
        </h1>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-sm font-semibold">
          <span className="rounded-full bg-black/50 px-3 py-1 text-arena-blue">
            {formatAmericanOdd(fight.oddFighterA)}
          </span>
          <span className="text-xs font-sans font-bold uppercase tracking-wide text-arena-text-faint">
            {fight.isTitleFight ? 'Luta pelo cinturão' : 'Main Event'}
          </span>
          <span className="rounded-full bg-black/50 px-3 py-1 text-arena-blue">
            {formatAmericanOdd(fight.oddFighterB)}
          </span>
        </div>

        {winnerName && (
          <p className="mt-3 rounded-full bg-arena-green/15 px-3 py-1 text-sm font-semibold text-arena-green">
            Vencedor: {winnerName}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-arena-text-muted">
          <span className="flex items-center gap-1.5">
            <Calendar size={14} /> {formatEventDate(event.date, 'long')}
          </span>
          {(event.arena || event.location) && (
            <span className="flex items-center gap-1.5">
              <MapPin size={14} /> {[event.arena, event.location].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' })}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-black transition-colors hover:bg-white/85"
        >
          Card completo <ChevronDown size={16} />
        </button>
      </div>
    </section>
  )
}
