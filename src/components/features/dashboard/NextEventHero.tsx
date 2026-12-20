import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, MapPin, Swords } from 'lucide-react'
import type { MmaEvent } from '@/types/event'
import type { Fight } from '@/types/fight'
import type { Bet } from '@/types/bet'
import type { Profile } from '@/types/profile'
import { Badge } from '@/components/ui/Badge'
import { titleName } from '@/components/features/events/MainEventHero'
import { formatCountdown, formatEventDate } from '@/utils/eventDate'
import { EVENT_STATUS_LABELS, EVENT_STATUS_TONES, EVENT_TYPE_LABELS } from '@/utils/mmaConstants'
import { formatAmericanOdd } from '@/utils/odds'

interface NextEventHeroProps {
  event: MmaEvent
  fights: Fight[]
  bets: Bet[]
  profiles: Profile[]
}

/** Banner em destaque, no tamanho natural; o fundo desfocado preenche as sobras de qualquer proporção. */
function BannerStage({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null

  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-arena-border bg-arena-surface shadow-[0_0_60px_-20px_var(--color-arena-red)]">
      <img
        src={url}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
      />
      <img
        src={url}
        alt={`Banner de ${name}`}
        onError={() => setFailed(true)}
        className="mx-auto block h-auto max-h-[34rem] w-full object-contain"
      />
    </div>
  )
}

/** Destaque da tela inicial: o banner do próximo evento grande, com contagem regressiva e o main event. */
export function NextEventHero({ event, fights, bets, profiles }: NextEventHeroProps) {
  const countdown = event.status === 'IN_PROGRESS' ? 'Acontecendo agora' : formatCountdown(event.date)
  const mainFight =
    fights.find((fight) => fight.isMainEvent) ??
    [...fights].sort((a, b) => b.cardPosition - a.cardPosition)[0]
  const hasBanner = Boolean(event.bannerUrl)
  const eventHref = `/events/${event.id}`

  return (
    <div className={hasBanner ? 'grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : ''}>
      {event.bannerUrl && (
        <Link to={eventHref} className="block transition-transform hover:scale-[1.01]">
          <BannerStage url={event.bannerUrl} name={event.name} />
        </Link>
      )}

      <div className="rounded-2xl border border-arena-border bg-arena-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-arena-text-faint">
            {EVENT_TYPE_LABELS[event.type]}
          </p>
          <Badge tone={EVENT_STATUS_TONES[event.status]}>{EVENT_STATUS_LABELS[event.status]}</Badge>
        </div>

        <h2 className="mt-2 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{event.name}</h2>
        {countdown && <p className="mt-3 text-4xl font-black text-arena-red sm:text-5xl">{countdown}</p>}

        <div className="mt-4 flex flex-col gap-1.5 text-sm text-arena-text-muted">
          <span className="flex items-center gap-2">
            <Calendar size={14} className="text-arena-text-faint" />
            {formatEventDate(event.date, 'long')}
          </span>
          {(event.arena || event.location) && (
            <span className="flex items-center gap-2">
              <MapPin size={14} className="text-arena-text-faint" />
              {[event.arena, event.location].filter(Boolean).join(' · ')}
            </span>
          )}
          <span className="flex items-center gap-2">
            <Swords size={14} className="text-arena-text-faint" />
            {fights.length} {fights.length === 1 ? 'luta' : 'lutas'}
          </span>
        </div>

        {mainFight && (
          <div className="mt-5 rounded-xl border border-arena-border bg-arena-bg p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-arena-text-faint">
              {mainFight.isTitleFight ? 'Luta pelo cinturão' : 'Main Event'}
            </p>
            <p className="mt-1 text-xl font-black uppercase leading-tight sm:text-2xl">
              {titleName(mainFight.fighterAName)} <span className="text-arena-red">x</span>{' '}
              {titleName(mainFight.fighterBName)}
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-arena-blue">
              {formatAmericanOdd(mainFight.oddFighterA)}
              <span className="mx-2 text-arena-text-faint">·</span>
              {formatAmericanOdd(mainFight.oddFighterB)}
            </p>
          </div>
        )}

        {fights.length > 0 && profiles.length > 0 && (
          <div className="mt-4 space-y-0.5 text-sm">
            {profiles.map((profile) => {
              const count = bets.filter((bet) => bet.profileId === profile.id).length
              return (
                <p key={profile.id} className="text-arena-text-muted">
                  <span className="font-medium text-arena-text">{profile.name}</span> apostou em {count} de{' '}
                  {fights.length} {fights.length === 1 ? 'luta' : 'lutas'}
                </p>
              )
            })}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={eventHref}
            className="rounded-lg bg-arena-red px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-arena-red/85"
          >
            Apostar
          </Link>
          <Link
            to={eventHref}
            className="rounded-lg border border-arena-border px-6 py-3 text-sm font-semibold transition-colors hover:bg-arena-surface-hover"
          >
            Ver card completo
          </Link>
        </div>
      </div>
    </div>
  )
}
