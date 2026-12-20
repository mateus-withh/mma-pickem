import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Swords } from 'lucide-react'
import { useEventStore } from '@/store/eventStore'
import { useMyProfile } from '@/hooks/useMyProfile'
import { EventCard } from '@/components/features/events/EventCard'
import { EventFormDialog } from '@/components/features/events/EventFormDialog'
import { Button } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { PageHeader } from '@/components/ui/PageHeader'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { groupActiveEvents } from '@/utils/eventDate'
import type { MmaEvent } from '@/types/event'
import type { Fight } from '@/types/fight'

interface EventSectionProps {
  title: string
  events: MmaEvent[]
  fightsByEvent: Record<string, Fight[]>
}

function EventSection({ title, events, fightsByEvent }: EventSectionProps) {
  if (events.length === 0) return null

  return (
    <section className="space-y-3">
      <SectionLabel>
        {title} ({events.length})
      </SectionLabel>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} fightCount={(fightsByEvent[event.id] ?? []).length} />
        ))}
      </div>
    </section>
  )
}

export function EventsPage() {
  const events = useEventStore((state) => state.events)
  const fightsByEvent = useEventStore((state) => state.fightsByEvent)
  const isLoading = useEventStore((state) => state.isLoading)
  const loadEvents = useEventStore((state) => state.loadEvents)
  const loadFights = useEventStore((state) => state.loadFights)
  const createEvent = useEventStore((state) => state.createEvent)
  const { isAdmin } = useMyProfile()

  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  useEffect(() => {
    events.forEach((event) => {
      if (!fightsByEvent[event.id]) loadFights(event.id)
    })
  }, [events, fightsByEvent, loadFights])

  const { inProgress, upcoming } = groupActiveEvents(events)
  const hasActive = inProgress.length + upcoming.length > 0
  const hasFinished = events.some((event) => event.status === 'FINISHED')

  return (
    <div className="space-y-8">
      <PageHeader
        kicker={`${events.length} ${events.length === 1 ? 'evento' : 'eventos'}`}
        title="Eventos"
        description={
          isAdmin
            ? 'Cadastre eventos, lutas e odds americanas.'
            : 'Eventos em andamento e próximos. Os finalizados estão no Histórico.'
        }
        actions={
          isAdmin ? (
            <Button variant="primary" onClick={() => setIsCreating(true)}>
              <Plus size={16} /> Novo evento
            </Button>
          ) : undefined
        }
      />

      {isLoading && events.length === 0 ? (
        <p className="text-sm text-arena-text-muted">Carregando eventos...</p>
      ) : events.length === 0 ? (
        <ComingSoon
          icon={Swords}
          title="Nenhum evento cadastrado ainda"
          description={
            isAdmin
              ? 'Clique em "Novo evento" para criar seu primeiro card de MMA e começar a adicionar lutas e odds.'
              : 'O administrador ainda não cadastrou nenhum evento.'
          }
          phase="Eventos"
        />
      ) : !hasActive ? (
        <ComingSoon
          icon={Swords}
          title="Nenhum evento em andamento ou próximo"
          description={
            hasFinished
              ? 'Os eventos finalizados estão na aba Histórico.'
              : isAdmin
                ? 'Clique em "Novo evento" para cadastrar o próximo card.'
                : 'Assim que o administrador cadastrar o próximo card, ele aparece aqui.'
          }
          phase="Eventos"
        />
      ) : (
        <div className="space-y-8">
          <EventSection title="Em andamento" events={inProgress} fightsByEvent={fightsByEvent} />
          <EventSection title="Próximos" events={upcoming} fightsByEvent={fightsByEvent} />
        </div>
      )}

      {hasFinished && (
        <Link
          to="/historico"
          className="inline-block border-b border-arena-text text-base font-medium hover:border-arena-red hover:text-arena-red"
        >
          Ver eventos finalizados no Histórico →
        </Link>
      )}

      {isCreating && (
        <EventFormDialog
          onClose={() => setIsCreating(false)}
          onSave={async (values) => {
            await createEvent(values)
          }}
        />
      )}
    </div>
  )
}
