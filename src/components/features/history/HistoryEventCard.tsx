import { Link } from 'react-router-dom'
import type { MmaEvent } from '@/types/event'
import type { Fight } from '@/types/fight'
import type { Bet } from '@/types/bet'
import type { Profile } from '@/types/profile'
import { Badge } from '@/components/ui/Badge'
import { EventBanner } from '@/components/features/events/EventBanner'
import { formatUfcPoints } from '@/utils/currency'
import { formatEventDate } from '@/utils/eventDate'
import { computeProfileEventProfit } from '@/utils/statistics'
import { EVENT_STATUS_LABELS, EVENT_STATUS_TONES, EVENT_TYPE_LABELS } from '@/utils/mmaConstants'

interface HistoryEventCardProps {
  event: MmaEvent
  fights: Fight[]
  /** Apostas já filtradas para este evento. */
  eventBets: Bet[]
  profiles: Profile[]
}

export function HistoryEventCard({ event, fights, eventBets, profiles }: HistoryEventCardProps) {
  return (
    <Link
      to={`/events/${event.id}`}
      className="group block overflow-hidden rounded-md border border-arena-border bg-arena-surface p-5 transition-colors hover:border-arena-text-muted"
    >
      <EventBanner url={event.bannerUrl} />

      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-widest text-arena-text-muted">
          {EVENT_TYPE_LABELS[event.type]}
        </p>
        <Badge tone={EVENT_STATUS_TONES[event.status]}>{EVENT_STATUS_LABELS[event.status]}</Badge>
      </div>

      <h3 className="mt-2 font-condensed text-3xl font-extrabold uppercase leading-[0.95] group-hover:text-arena-red">
        {event.name}
      </h3>

      <p className="mt-3 font-mono text-xs uppercase tracking-wider text-arena-text-muted">
        {formatEventDate(event.date)} · {fights.length} {fights.length === 1 ? 'luta' : 'lutas'}
      </p>
      {(event.arena || event.location) && (
        <p className="mt-1 text-sm text-arena-text-muted">
          {[event.arena, event.location].filter(Boolean).join(' · ')}
        </p>
      )}

      {profiles.length > 0 && (
        <div className="mt-4 space-y-1 border-t border-arena-border pt-3">
          {profiles.map((profile) => {
            const profit = computeProfileEventProfit(profile.id, eventBets)
            return (
              <p key={profile.id} className="flex items-baseline justify-between gap-3 text-base">
                <span className="font-semibold">{profile.name}</span>
                {profit === null ? (
                  <span className="font-mono text-xs text-arena-text-faint">sem apostas liquidadas</span>
                ) : (
                  <span
                    className={`font-mono text-sm ${
                      profit > 0
                        ? 'text-arena-green'
                        : profit < 0
                          ? 'text-[#ff6a4d]'
                          : 'text-arena-text-faint'
                    }`}
                  >
                    {formatUfcPoints(profit, { showSign: true })}
                  </span>
                )}
              </p>
            )
          })}
        </div>
      )}
    </Link>
  )
}
