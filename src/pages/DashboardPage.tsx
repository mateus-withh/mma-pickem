import { useEffect } from 'react'
import { Swords } from 'lucide-react'
import { useProfileStore } from '@/store/profileStore'
import { useEventStore } from '@/store/eventStore'
import { useBetStore } from '@/store/betStore'
import { useMyProfile } from '@/hooks/useMyProfile'
import { DashboardHero } from '@/components/features/dashboard/DashboardHero'
import { ScoreTape } from '@/components/features/dashboard/ScoreTape'
import { FormStrip } from '@/components/features/dashboard/FormStrip'
import { RecentResenha } from '@/components/features/resenha/RecentResenha'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { groupActiveEvents } from '@/utils/eventDate'

function todayLabel(): string {
  return new Date()
    .toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
    .replace(/[.,]/g, '')
    .toUpperCase()
}

export function DashboardPage() {
  const profiles = useProfileStore((state) => state.profiles)
  const wallets = useProfileStore((state) => state.wallets)
  const isLoadingProfiles = useProfileStore((state) => state.isLoading)
  const { myProfileId } = useMyProfile()

  const events = useEventStore((state) => state.events)
  const fightsByEvent = useEventStore((state) => state.fightsByEvent)
  const loadEvents = useEventStore((state) => state.loadEvents)
  const loadFights = useEventStore((state) => state.loadFights)

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)

  useEffect(() => {
    loadEvents()
    loadBets()
  }, [loadEvents, loadBets])

  useEffect(() => {
    events.forEach((event) => {
      if (!fightsByEvent[event.id]) loadFights(event.id)
    })
  }, [events, fightsByEvent, loadFights])

  const activeProfiles = profiles.filter((profile) => profile.active)

  const { inProgress, upcoming } = groupActiveEvents(events)
  const nextEvent = inProgress[0] ?? upcoming[0]

  const nextEventFights = nextEvent ? (fightsByEvent[nextEvent.id] ?? []) : []
  // Main Event marcado; se nenhum, a última luta do card (maior posição)
  const mainFight =
    nextEventFights.find((fight) => fight.isMainEvent) ??
    [...nextEventFights].sort((a, b) => b.cardPosition - a.cardPosition)[0]

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
        <span>{todayLabel()}</span>
        {nextEvent && <span>{inProgress.length > 0 ? 'Evento em andamento' : 'Próximo evento'}</span>}
      </div>

      {nextEvent ? (
        <DashboardHero event={nextEvent} mainFight={mainFight} fightCount={nextEventFights.length} />
      ) : (
        <ComingSoon
          icon={Swords}
          title="Nenhum evento em aberto"
          description='Cadastre um evento na aba "Eventos" para vê-lo aparecer aqui.'
          phase="Eventos"
        />
      )}

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[7fr_5fr]">
        {isLoadingProfiles && profiles.length === 0 ? (
          <p className="text-sm text-arena-text-muted">Carregando perfis...</p>
        ) : (
          <ScoreTape profiles={activeProfiles} wallets={wallets} bets={bets} myProfileId={myProfileId} />
        )}
        <RecentResenha
          profiles={profiles}
          myProfileId={myProfileId}
          openHref={nextEvent ? `/events/${nextEvent.id}` : undefined}
        />
      </div>

      {myProfileId && <FormStrip bets={bets} profileId={myProfileId} />}
    </div>
  )
}
