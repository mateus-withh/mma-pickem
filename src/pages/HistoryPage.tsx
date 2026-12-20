import { useEffect, useState } from 'react'
import { History } from 'lucide-react'
import clsx from 'clsx'
import { useEventStore } from '@/store/eventStore'
import { useBetStore } from '@/store/betStore'
import { useProfileStore } from '@/store/profileStore'
import { HistoryEventCard } from '@/components/features/history/HistoryEventCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { monthKey, monthLongLabel, monthShortLabel, parseEventDate } from '@/utils/eventDate'
import type { MmaEvent } from '@/types/event'

interface MonthChipProps {
  label: string
  active: boolean
  onClick: () => void
}

function MonthChip({ label, active, onClick }: MonthChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'shrink-0 whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
        active
          ? 'border-arena-red bg-arena-red text-white'
          : 'border-arena-border text-arena-text-muted hover:bg-arena-surface-hover hover:text-arena-text',
      )}
    >
      {label}
    </button>
  )
}

export function HistoryPage() {
  const events = useEventStore((state) => state.events)
  const fightsByEvent = useEventStore((state) => state.fightsByEvent)
  const loadEvents = useEventStore((state) => state.loadEvents)
  const loadFights = useEventStore((state) => state.loadFights)

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)

  const profiles = useProfileStore((state) => state.profiles)
  const activeProfiles = profiles.filter((profile) => profile.active)

  const [selectedMonth, setSelectedMonth] = useState<string>('ALL')

  useEffect(() => {
    loadEvents()
    loadBets()
  }, [loadEvents, loadBets])

  useEffect(() => {
    events.forEach((event) => {
      if (!fightsByEvent[event.id]) loadFights(event.id)
    })
  }, [events, fightsByEvent, loadFights])

  // Histórico = eventos finalizados, do mais recente para o mais antigo
  const finishedEvents = events
    .filter((event) => event.status === 'FINISHED')
    .sort((a, b) => parseEventDate(b.date).getTime() - parseEventDate(a.date).getTime())

  const eventsByMonth = new Map<string, MmaEvent[]>()
  for (const event of finishedEvents) {
    const key = monthKey(event.date)
    eventsByMonth.set(key, [...(eventsByMonth.get(key) ?? []), event])
  }
  const monthKeys = [...eventsByMonth.keys()]

  // se o mês escolhido deixou de existir (ex.: evento removido), volta para "Todos"
  const activeFilter = selectedMonth !== 'ALL' && eventsByMonth.has(selectedMonth) ? selectedMonth : 'ALL'
  const visibleMonthKeys = activeFilter === 'ALL' ? monthKeys : [activeFilter]

  return (
    <div className="space-y-8">
      <PageHeader
        kicker={`${finishedEvents.length} ${finishedEvents.length === 1 ? 'evento finalizado' : 'eventos finalizados'}`}
        title="Histórico"
        description="Eventos finalizados, odds usadas, apostas e resultados."
      />

      {finishedEvents.length === 0 ? (
        <ComingSoon
          icon={History}
          title="Nenhum evento finalizado ainda"
          description='Quando um evento for marcado como "Finalizado", ele aparece aqui.'
          phase="Eventos"
        />
      ) : (
        <>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
            <MonthChip
              label={`Todos (${finishedEvents.length})`}
              active={activeFilter === 'ALL'}
              onClick={() => setSelectedMonth('ALL')}
            />
            {monthKeys.map((key) => (
              <MonthChip
                key={key}
                label={`${monthShortLabel(key)} (${eventsByMonth.get(key)?.length ?? 0})`}
                active={activeFilter === key}
                onClick={() => setSelectedMonth(key)}
              />
            ))}
          </div>

          <div className="space-y-8">
            {visibleMonthKeys.map((key) => (
              <section key={key} className="space-y-3">
                <SectionLabel>{monthLongLabel(key)}</SectionLabel>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(eventsByMonth.get(key) ?? []).map((event) => (
                    <HistoryEventCard
                      key={event.id}
                      event={event}
                      fights={fightsByEvent[event.id] ?? []}
                      eventBets={bets.filter((bet) => bet.eventId === event.id)}
                      profiles={activeProfiles}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
