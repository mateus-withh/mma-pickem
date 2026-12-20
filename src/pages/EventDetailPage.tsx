import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Plus, Trash2, ClipboardCheck } from 'lucide-react'
import { useEventStore } from '@/store/eventStore'
import { useBetStore } from '@/store/betStore'
import { useProfileStore } from '@/store/profileStore'
import { useResultStore } from '@/store/resultStore'
import { useMyProfile } from '@/hooks/useMyProfile'
import { EventFormDialog } from '@/components/features/events/EventFormDialog'
import { EventBanner } from '@/components/features/events/EventBanner'
import { MainEventHero } from '@/components/features/events/MainEventHero'
import { FightCard } from '@/components/features/fights/FightCard'
import { FightFormDialog } from '@/components/features/fights/FightFormDialog'
import { FightBettingPanel } from '@/components/features/bets/FightBettingPanel'
import { ResultFormDialog } from '@/components/features/results/ResultFormDialog'
import { ResenhaSection } from '@/components/features/resenha/ResenhaSection'
import { useEventResenha } from '@/hooks/useEventResenha'
import { FightResultSummary } from '@/components/features/results/FightResultSummary'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { removeEventBanner } from '@/services/bannerService'
import { formatEventDate } from '@/utils/eventDate'
import { EVENT_STATUS_LABELS, EVENT_STATUS_TONES, EVENT_TYPE_LABELS } from '@/utils/mmaConstants'
import { Swords } from 'lucide-react'
import type { Fight } from '@/types/fight'

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()

  const events = useEventStore((state) => state.events)
  const fightsByEvent = useEventStore((state) => state.fightsByEvent)
  const loadEvents = useEventStore((state) => state.loadEvents)
  const loadFights = useEventStore((state) => state.loadFights)
  const updateEvent = useEventStore((state) => state.updateEvent)
  const deleteEvent = useEventStore((state) => state.deleteEvent)
  const createFight = useEventStore((state) => state.createFight)
  const updateFight = useEventStore((state) => state.updateFight)
  const deleteFight = useEventStore((state) => state.deleteFight)

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)
  const placeBet = useBetStore((state) => state.placeBet)
  const cancelPendingBet = useBetStore((state) => state.cancelPendingBet)

  const resultsByFight = useResultStore((state) => state.resultsByFight)
  const loadResult = useResultStore((state) => state.loadResult)
  const registerResult = useResultStore((state) => state.registerResult)
  const deleteResult = useResultStore((state) => state.deleteResult)

  const profiles = useProfileStore((state) => state.profiles)
  const wallets = useProfileStore((state) => state.wallets)
  const activeProfiles = profiles.filter((profile) => profile.active)
  const { isAdmin, myProfileId } = useMyProfile()
  const resenha = useEventResenha(eventId)

  const [isEditingEvent, setIsEditingEvent] = useState(false)
  const [fightDialog, setFightDialog] = useState<{ mode: 'create' } | { mode: 'edit'; fight: Fight } | null>(
    null,
  )
  const [resultDialogFight, setResultDialogFight] = useState<Fight | null>(null)

  useEffect(() => {
    if (events.length === 0) loadEvents()
  }, [events.length, loadEvents])

  useEffect(() => {
    if (eventId) loadFights(eventId)
  }, [eventId, loadFights])

  useEffect(() => {
    loadBets()
  }, [loadBets])

  useEffect(() => {
    if (eventId) {
      const fightsForEvent = fightsByEvent[eventId] ?? []
      fightsForEvent.forEach((fight) => loadResult(fight.id))
    }
  }, [eventId, fightsByEvent, loadResult])

  const event = events.find((e) => e.id === eventId)
  const fights = eventId ? (fightsByEvent[eventId] ?? []) : []
  // Main Event marcado; se nenhum, a última luta do card (maior posição)
  const mainFight =
    fights.find((fight) => fight.isMainEvent) ??
    [...fights].sort((a, b) => b.cardPosition - a.cardPosition)[0]
  const mainResult = mainFight ? resultsByFight[mainFight.id] : undefined
  // Com banner oficial cadastrado, ele é o destaque; as fotos dos lutadores só entram sem banner
  const showHero = Boolean(mainFight) && !event?.bannerUrl

  if (!event) {
    return (
      <div className="space-y-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
        >
          <ArrowLeft size={15} /> Voltar para eventos
        </Link>
        <ComingSoon
          icon={Swords}
          title="Evento não encontrado"
          description="Esse evento pode ter sido removido. Volte para a lista de eventos."
          phase="Eventos"
        />
      </div>
    )
  }

  async function handleDeleteEvent() {
    if (!eventId) return
    if (!window.confirm(`Excluir o evento "${event?.name}" e todas as suas lutas?`)) return
    const bannerUrl = event?.bannerUrl
    try {
      await deleteEvent(eventId)
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não foi possível excluir o evento.')
      return
    }
    void removeEventBanner(bannerUrl)
    navigate('/events')
  }

  async function handleDeleteFight(fight: Fight) {
    if (!eventId) return
    if (!window.confirm(`Excluir a luta ${fight.fighterAName} vs ${fight.fighterBName}?`)) return
    try {
      await deleteFight(fight.id, eventId)
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Não foi possível excluir a luta.')
    }
  }

  function handleDeleteResult(fight: Fight) {
    if (
      !window.confirm(
        `Remover o resultado de ${fight.fighterAName} vs ${fight.fighterBName}? As apostas voltam a ficar pendentes.`,
      )
    ) {
      return
    }
    deleteResult(fight.id)
  }

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
      >
        <ArrowLeft size={15} /> Voltar para eventos
      </Link>

      {mainFight && showHero && (
        <MainEventHero
          event={event}
          fight={mainFight}
          winner={
            mainResult?.outcome === 'FIGHTER_A' || mainResult?.outcome === 'FIGHTER_B'
              ? mainResult.outcome
              : null
          }
          scrollToId="card-completo"
        />
      )}

      <div className="border-t border-arena-border pt-4 md:flex md:gap-6">
        <EventBanner url={event.bannerUrl} variant="side" />

        <div className="flex-1 pt-4 md:pt-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-arena-text-muted">
                {EVENT_TYPE_LABELS[event.type]}
              </p>
              {showHero ? (
                <p className="mt-1 font-condensed text-4xl font-extrabold uppercase leading-none">
                  {event.name}
                </p>
              ) : (
                <h1 className="mt-1 font-condensed text-5xl font-extrabold uppercase leading-none">
                  {event.name}
                </h1>
              )}
            </div>
            <Badge tone={EVENT_STATUS_TONES[event.status]}>{EVENT_STATUS_LABELS[event.status]}</Badge>
          </div>

          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs uppercase tracking-wider text-arena-text-muted">
            <span>{formatEventDate(event.date, 'long')}</span>
            {(event.arena || event.location) && (
              <span>{[event.arena, event.location].filter(Boolean).join(' · ')}</span>
            )}
            <span>
              {fights.length} {fights.length === 1 ? 'luta' : 'lutas'}
            </span>
          </p>

          {isAdmin && (
            <div className="mt-4 flex gap-2 border-t border-arena-border pt-4">
              <Button variant="secondary" onClick={() => setIsEditingEvent(true)}>
                <Pencil size={14} /> Editar evento
              </Button>
              <Button variant="ghost" onClick={handleDeleteEvent}>
                <Trash2 size={14} /> Excluir evento
              </Button>
            </div>
          )}
        </div>
      </div>

      <div
        id="card-completo"
        className="flex scroll-mt-6 items-center justify-between border-t border-arena-border pt-3"
      >
        <span className="font-mono text-xs uppercase tracking-widest text-arena-text-muted">
          Lutas ({fights.length})
        </span>
        {isAdmin && (
          <Button variant="primary" onClick={() => setFightDialog({ mode: 'create' })}>
            <Plus size={16} /> Adicionar luta
          </Button>
        )}
      </div>

      {fights.length === 0 ? (
        <ComingSoon
          icon={Swords}
          title="Nenhuma luta cadastrada"
          description={
            isAdmin
              ? 'Clique em "Adicionar luta" para cadastrar o confronto, a categoria de peso e as odds americanas.'
              : 'O administrador ainda não cadastrou as lutas deste evento.'
          }
          phase="Eventos"
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {fights.map((fight) => {
            const result = resultsByFight[fight.id]

            return (
              <div key={fight.id}>
                <FightCard
                  fight={fight}
                  winner={
                    result?.outcome === 'FIGHTER_A' || result?.outcome === 'FIGHTER_B' ? result.outcome : null
                  }
                  onEdit={isAdmin ? () => setFightDialog({ mode: 'edit', fight }) : undefined}
                  onDelete={isAdmin ? () => handleDeleteFight(fight) : undefined}
                />

                {result ? (
                  <FightResultSummary
                    fight={fight}
                    result={result}
                    onEdit={isAdmin ? () => setResultDialogFight(fight) : undefined}
                    onDelete={isAdmin ? () => handleDeleteResult(fight) : undefined}
                  />
                ) : (
                  isAdmin && (
                    <Button
                      variant="secondary"
                      className="mt-2 w-full"
                      onClick={() => setResultDialogFight(fight)}
                    >
                      <ClipboardCheck size={14} /> Registrar resultado
                    </Button>
                  )
                )}

                <FightBettingPanel
                  fight={fight}
                  profiles={activeProfiles}
                  wallets={wallets}
                  betsForFight={bets.filter((bet) => bet.fightId === fight.id)}
                  myProfileId={myProfileId}
                  isFinished={Boolean(result)}
                  onPlaceBet={(profileId, selection, stake) =>
                    placeBet({ profileId, fight, selection, stake })
                  }
                  onCancelBet={(betId) => cancelPendingBet(betId)}
                />

                <ResenhaSection
                  title="Resenha da luta"
                  eventId={event.id}
                  fightId={fight.id}
                  comments={resenha.comments}
                  reactions={resenha.reactions}
                  profiles={profiles}
                  myProfileId={myProfileId}
                  isAdmin={isAdmin}
                  onChanged={resenha.reload}
                  placeholder="Quem leva essa? Mande a sua..."
                />
              </div>
            )
          })}
        </div>
      )}

      {event && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-arena-text-muted">
            Resenha do evento
          </h2>
          <ResenhaSection
            title="Papo do evento"
            defaultOpen
            eventId={event.id}
            comments={resenha.comments}
            reactions={resenha.reactions}
            profiles={profiles}
            myProfileId={myProfileId}
            isAdmin={isAdmin}
            onChanged={resenha.reload}
            placeholder="O que você achou do card?"
          />
        </section>
      )}

      {isAdmin && isEditingEvent && (
        <EventFormDialog
          event={event}
          onClose={() => setIsEditingEvent(false)}
          onSave={(values) => updateEvent(event.id, values)}
        />
      )}

      {isAdmin && fightDialog?.mode === 'create' && eventId && (
        <FightFormDialog
          defaultCardPosition={fights.length + 1}
          onClose={() => setFightDialog(null)}
          onSave={(values) => createFight({ ...values, eventId })}
        />
      )}

      {isAdmin && fightDialog?.mode === 'edit' && eventId && (
        <FightFormDialog
          fight={fightDialog.fight}
          defaultCardPosition={fightDialog.fight.cardPosition}
          onClose={() => setFightDialog(null)}
          onSave={(values) => updateFight(fightDialog.fight.id, eventId, values)}
        />
      )}

      {isAdmin && resultDialogFight && eventId && (
        <ResultFormDialog
          fight={resultDialogFight}
          existingResult={resultsByFight[resultDialogFight.id]}
          onClose={() => setResultDialogFight(null)}
          onSave={(values) =>
            registerResult({
              fightId: resultDialogFight.id,
              eventId,
              ...values,
            })
          }
        />
      )}
    </div>
  )
}
