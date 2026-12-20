import { useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import type { MmaEvent } from '@/types/event'
import type { Fight } from '@/types/fight'
import { initials, titleName } from '@/components/features/events/MainEventHero'
import { formatCountdown, formatEventDate } from '@/utils/eventDate'
import { EVENT_TYPE_LABELS } from '@/utils/mmaConstants'
import { formatAmericanOdd } from '@/utils/odds'

interface DashboardHeroProps {
  event: MmaEvent
  /** Luta que ocupa o destaque (main event); ausente = só o texto. */
  mainFight?: Fight
  fightCount: number
}

function Portrait({
  name,
  url,
  odd,
  fighterId,
  side,
}: {
  name: string
  url?: string
  odd: number
  fighterId?: string
  side: 'left' | 'right'
}) {
  const [failed, setFailed] = useState(false)
  const showPhoto = Boolean(url) && !failed

  const photo = (
    <div
      className={clsx(
        'absolute inset-0 bg-arena-surface-hover',
        side === 'left'
          ? '[clip-path:polygon(0_0,100%_0,78%_100%,0_100%)]'
          : '[clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]',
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
        <div className="flex h-full w-full items-center justify-center font-condensed text-8xl font-extrabold text-arena-text/15">
          {initials(name)}
        </div>
      )}
      <div
        className={clsx(
          'absolute bottom-0 bg-arena-bg px-4 py-3',
          side === 'left' ? 'left-0' : 'right-0 text-right',
        )}
      >
        <p className="font-condensed text-3xl font-extrabold uppercase leading-none sm:text-4xl">
          {titleName(name)}
        </p>
        <p className="mt-1 font-mono text-sm font-semibold text-arena-gold">{formatAmericanOdd(odd)}</p>
      </div>
    </div>
  )

  return (
    <div className={clsx('relative min-w-0 flex-1', side === 'right' && '-ml-14')}>
      {fighterId ? (
        <Link to={`/lutadores/${fighterId}`} aria-label={name} className="absolute inset-0 z-10" />
      ) : null}
      {photo}
    </div>
  )
}

/** Lado direito com o banner do evento (tamanho natural) e, embaixo, o main event com as odds. */
function BannerSide({ event, mainFight }: { event: MmaEvent; mainFight?: Fight }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null

  return (
    <div className="flex min-w-0 flex-col justify-center gap-3 pb-5 lg:basis-1/2 lg:pt-5">
      <Link to={`/events/${event.id}`} className="block border border-arena-border bg-arena-surface">
        <img
          src={event.bannerUrl}
          alt={`Banner de ${event.name}`}
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          className="mx-auto h-auto max-h-[460px] w-full object-contain"
        />
      </Link>
      {mainFight && (
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
          <span>
            Main event · <span className="text-arena-text">{titleName(mainFight.fighterAName)}</span>{' '}
            <span className="text-arena-gold">{formatAmericanOdd(mainFight.oddFighterA)}</span> x{' '}
            <span className="text-arena-text">{titleName(mainFight.fighterBName)}</span>{' '}
            <span className="text-arena-gold">{formatAmericanOdd(mainFight.oddFighterB)}</span>
          </span>
        </p>
      )}
    </div>
  )
}

/** Destaque do próximo evento no Início: título gigante e o main event em cortes diagonais. */
export function DashboardHero({ event, mainFight, fightCount }: DashboardHeroProps) {
  const countdown = event.status === 'IN_PROGRESS' ? 'Acontecendo agora' : formatCountdown(event.date)

  return (
    <section className="flex flex-col border-t-2 border-arena-text lg:min-h-[440px] lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-8 py-5 lg:basis-1/2 lg:pr-6">
        <p className="font-mono text-xs uppercase tracking-widest text-arena-text-muted">
          {EVENT_TYPE_LABELS[event.type]} · {formatEventDate(event.date)} · {fightCount}{' '}
          {fightCount === 1 ? 'luta' : 'lutas'}
        </p>

        <h1 className="break-words font-condensed text-[clamp(40px,5.5vw,88px)] font-extrabold uppercase leading-[0.82] tracking-tight">
          {event.name}
        </h1>

        <div className="space-y-4">
          {countdown && (
            <p className="flex items-center gap-2.5 font-mono text-sm font-medium uppercase">
              <span className="h-2 w-2 bg-arena-red" aria-hidden="true" />
              {countdown}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to={`/events/${event.id}`}
              className="rounded-sm bg-arena-red px-7 py-3.5 text-base font-semibold uppercase tracking-widest text-white transition-colors hover:bg-arena-red/85"
            >
              Apostar
            </Link>
            <Link
              to={`/events/${event.id}`}
              className="border-b border-arena-text pb-0.5 text-base font-medium transition-colors hover:border-arena-red hover:text-arena-red"
            >
              Ver o card completo
            </Link>
          </div>
        </div>
      </div>

      {event.bannerUrl ? (
        <BannerSide event={event} mainFight={mainFight} />
      ) : (
        mainFight && (
          <div className="relative flex h-80 min-w-0 lg:h-auto lg:basis-1/2">
            <Portrait
              name={mainFight.fighterAName}
              url={mainFight.fighterAPhotoUrl}
              odd={mainFight.oddFighterA}
              fighterId={mainFight.fighterAId}
              side="left"
            />
            <Portrait
              name={mainFight.fighterBName}
              url={mainFight.fighterBPhotoUrl}
              odd={mainFight.oddFighterB}
              fighterId={mainFight.fighterBId}
              side="right"
            />
          </div>
        )
      )}
    </section>
  )
}
