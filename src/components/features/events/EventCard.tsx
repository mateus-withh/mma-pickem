import { Link } from 'react-router-dom'
import type { MmaEvent } from '@/types/event'
import { Badge } from '@/components/ui/Badge'
import { EventBanner } from './EventBanner'
import { formatEventDate } from '@/utils/eventDate'
import { EVENT_STATUS_LABELS, EVENT_STATUS_TONES, EVENT_TYPE_LABELS } from '@/utils/mmaConstants'

interface EventCardProps {
  event: MmaEvent
  fightCount: number
}

export function EventCard({ event, fightCount }: EventCardProps) {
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
        {formatEventDate(event.date)} · {fightCount} {fightCount === 1 ? 'luta' : 'lutas'}
      </p>
      {(event.location || event.arena) && (
        <p className="mt-1 text-sm text-arena-text-muted">
          {[event.arena, event.location].filter(Boolean).join(' · ')}
        </p>
      )}
    </Link>
  )
}
