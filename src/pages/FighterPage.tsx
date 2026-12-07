import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Star, Swords } from 'lucide-react'
import { useBetStore } from '@/store/betStore'
import { useProfileStore } from '@/store/profileStore'
import { useMyProfile } from '@/hooks/useMyProfile'
import { getFighter, listFighterAppearances, type FighterAppearance } from '@/services/fighterService'
import {
  MAX_NOTABLE_FIGHTS,
  listNotableFights,
  listRatingsForFighter,
  setNotableFight,
} from '@/services/fighterRatingService'
import { useSyncStore } from '@/store/syncStore'
import type { FighterNotableFight, FighterRating } from '@/types/fighterRating'
import { FighterSheetCard } from '@/components/features/fighters/FighterSheetCard'
import { FighterRatingDialog } from '@/components/features/fighters/FighterRatingDialog'
import { computeFighterSheet } from '@/utils/fighterOverall'
import type { Fighter } from '@/types/fighter'
import { FighterAvatar } from '@/components/features/fights/FighterAvatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { computeBettorLines, computeFighterRecord, didFighterWin, fighterOdd } from '@/utils/fighterStats'
import { formatEventDate } from '@/utils/eventDate'
import { formatPlainPercent, formatUfcPoints } from '@/utils/currency'
import { formatAmericanOdd } from '@/utils/odds'
import { FIGHT_OUTCOME_LABELS } from '@/utils/mmaConstants'

function StatBox({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-arena-border bg-arena-surface p-4">
      <p className="text-xs text-arena-text-faint">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-arena-text-faint">{hint}</p>}
    </div>
  )
}

function ResultBadge({ appearance }: { appearance: FighterAppearance }) {
  const won = didFighterWin(appearance)
  if (!appearance.result) return <Badge tone="muted">Sem resultado</Badge>
  if (won === true) return <Badge tone="green">Vitória</Badge>
  if (won === false) return <Badge tone="red">Derrota</Badge>
  return <Badge tone="muted">{FIGHT_OUTCOME_LABELS[appearance.result.outcome]}</Badge>
}

export function FighterPage() {
  const { fighterId } = useParams<{ fighterId: string }>()

  const [fighter, setFighter] = useState<Fighter | null | undefined>(undefined)
  const [appearances, setAppearances] = useState<FighterAppearance[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ratings, setRatings] = useState<FighterRating[]>([])
  const [notables, setNotables] = useState<FighterNotableFight[]>([])
  const [ratingTarget, setRatingTarget] = useState<FighterAppearance | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const syncTick = useSyncStore((state) => state.tick)

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)
  const profiles = useProfileStore((state) => state.profiles)
  const { myProfileId, isAdmin } = useMyProfile()
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    loadBets()
  }, [loadBets])

  // `syncTick` sobe quando o realtime avisa de qualquer alteração (inclusive do seu amigo).
  useEffect(() => {
    if (!fighterId) return
    let cancelled = false
    setError(null)
    Promise.all([
      getFighter(fighterId),
      listFighterAppearances(fighterId),
      listRatingsForFighter(fighterId),
      listNotableFights(fighterId),
    ])
      .then(([found, list, ratingRows, notableRows]) => {
        if (cancelled) return
        setFighter(found)
        setAppearances(list)
        setRatings(ratingRows)
        setNotables(notableRows)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o lutador.')
        setFighter(null)
      })
    return () => {
      cancelled = true
    }
  }, [fighterId, syncTick, reloadKey])

  const sheet = useMemo(() => computeFighterSheet(ratings), [ratings])
  const notableIds = useMemo(() => new Set(notables.map((n) => n.fightId)), [notables])
  const notableAppearances = appearances.filter((a) => notableIds.has(a.fight.id))

  async function toggleNotable(appearance: FighterAppearance) {
    if (!fighterId) return
    setActionError(null)
    try {
      await setNotableFight(fighterId, appearance.fight.id, !notableIds.has(appearance.fight.id))
      setReloadKey((key) => key + 1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Não foi possível destacar a luta.')
    }
  }

  const record = useMemo(() => computeFighterRecord(appearances), [appearances])
  const activeProfiles = profiles.filter((p) => p.active)
  const bettors = useMemo(
    () => computeBettorLines(appearances, bets, activeProfiles),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appearances, bets, profiles],
  )

  const back = (
    <Link
      to="/lutadores"
      className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
    >
      <ArrowLeft size={15} /> Voltar para lutadores
    </Link>
  )

  if (fighter === undefined) {
    return (
      <div className="space-y-4">
        {back}
        <p className="text-sm text-arena-text-muted">Carregando lutador...</p>
      </div>
    )
  }

  if (!fighter) {
    return (
      <div className="space-y-4">
        {back}
        <ComingSoon
          icon={Swords}
          title="Lutador não encontrado"
          description={error ?? 'Esse lutador pode ter sido removido.'}
          phase="Lutadores"
        />
      </div>
    )
  }

  const appRecordLabel = `${record.wins}-${record.losses}-${record.draws}`

  return (
    <div className="space-y-8">
      {back}

      <section className="relative isolate overflow-hidden rounded-3xl border border-arena-border bg-arena-surface">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_100%_at_0%_0%,var(--color-arena-red)_0%,transparent_70%)] opacity-25" />
        <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-end sm:p-8">
          <FighterAvatar
            name={fighter.name}
            photoUrl={fighter.photoUrl}
            shape="portrait"
            className="w-52 rounded-2xl border-2 border-arena-border text-6xl shadow-xl sm:w-64"
          />
          <div className="text-center sm:pb-2 sm:text-left">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-arena-text-faint">Lutador</p>
            <h1 className="mt-1 text-4xl font-black uppercase leading-none tracking-tight sm:text-6xl">
              {fighter.name}
            </h1>
            <p className="mt-3 text-sm text-arena-text-muted">
              Cartel no app:{' '}
              <span className="font-mono text-2xl font-extrabold text-arena-text">{appRecordLabel}</span>
              {record.noContests > 0 && <span> · {record.noContests} NC</span>}
            </p>
            <p className="mt-1 text-xs text-arena-text-faint">Contado pelos resultados registrados no app.</p>
          </div>
        </div>
      </section>

      {ratingTarget && myProfileId && fighterId && (
        <FighterRatingDialog
          fighterName={fighter.name}
          opponentName={ratingTarget.opponent.name}
          fightId={ratingTarget.fight.id}
          fighterId={fighterId}
          profileId={myProfileId}
          existing={ratings.find((r) => r.fightId === ratingTarget.fight.id && r.profileId === myProfileId)}
          onClose={() => setRatingTarget(null)}
          onSaved={() => setReloadKey((key) => key + 1)}
        />
      )}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatBox
          label="Lutas no app"
          value={String(record.totalFights)}
          hint={`${record.decided} com resultado`}
        />
        <StatBox label="Vitórias" value={String(record.wins)} hint={`${record.losses} derrotas`} />
        <StatBox
          label="Como azarão"
          value={String(record.timesUnderdog)}
          hint={record.timesUnderdog === 1 ? 'vez com odd positiva' : 'vezes com odd positiva'}
        />
        <StatBox label="Zebras" value={String(record.upsetWins)} hint="vitórias como azarão" />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-arena-text-faint">
          Ficha do lutador
        </h2>
        <FighterSheetCard sheet={sheet} />
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-arena-text-faint">
            Lutas notáveis
          </h2>
          <span className="text-xs text-arena-text-faint">
            {notableAppearances.length}/{MAX_NOTABLE_FIGHTS}
          </span>
        </div>
        {notableAppearances.length === 0 ? (
          <p className="text-sm text-arena-text-muted">
            {isAdmin
              ? 'Nenhuma luta destacada. Use a estrela no histórico abaixo para escolher até 5.'
              : 'Nenhuma luta destacada ainda.'}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {notableAppearances.map((appearance) => {
              const won = didFighterWin(appearance)
              const details = [
                appearance.result?.method,
                appearance.result?.round ? `Round ${appearance.result.round}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
              return (
                <div
                  key={appearance.fight.id}
                  className={`rounded-2xl border bg-arena-surface p-4 ${
                    won === true
                      ? 'border-arena-green/50'
                      : won === false
                        ? 'border-arena-red/50'
                        : 'border-arena-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <ResultBadge appearance={appearance} />
                    <span className="font-mono text-sm font-semibold text-arena-blue">
                      {formatAmericanOdd(fighterOdd(appearance))}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <FighterAvatar
                      name={appearance.opponent.name}
                      photoUrl={appearance.opponent.photoUrl}
                      size={56}
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-arena-text-faint">contra</p>
                      <p className="truncate font-bold">{appearance.opponent.name}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-arena-text-faint">
                    {appearance.event?.name ?? 'Evento removido'}
                    {appearance.event && ` · ${formatEventDate(appearance.event.date)}`}
                    {details && ` · ${details}`}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-arena-text-faint">
          Como a galera aposta nele
        </h2>
        {bettors.length === 0 ? (
          <p className="text-sm text-arena-text-muted">Nenhum perfil ativo.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {bettors.map((line) => (
              <div
                key={line.profileId}
                className="rounded-2xl border border-arena-border bg-arena-surface p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    {line.name}
                    {line.profileId === myProfileId && (
                      <span className="ml-1.5 text-xs text-arena-gold">você</span>
                    )}
                  </p>
                  <Badge tone={line.total > 0 ? 'red' : 'muted'}>
                    {line.total} {line.total === 1 ? 'aposta' : 'apostas'}
                  </Badge>
                </div>
                {line.total === 0 ? (
                  <p className="mt-3 text-sm text-arena-text-faint">Nunca apostou nele.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-arena-bg/60 py-2">
                      <p className="text-[11px] text-arena-text-faint">Acertos</p>
                      <p className="text-sm font-bold">
                        {line.won}/{line.won + line.lost}
                      </p>
                      <p className="text-[11px] text-arena-text-faint">
                        {line.hitRate === null ? 'sem resultado' : formatPlainPercent(line.hitRate)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-arena-bg/60 py-2">
                      <p className="text-[11px] text-arena-text-faint">Resultado</p>
                      <p
                        className={`text-sm font-bold ${
                          line.net > 0 ? 'text-arena-green' : line.net < 0 ? 'text-arena-red' : ''
                        }`}
                      >
                        {formatUfcPoints(line.net, { showSign: true })}
                      </p>
                    </div>
                    <div className="rounded-lg bg-arena-bg/60 py-2">
                      <p className="text-[11px] text-arena-text-faint">Pendentes</p>
                      <p className="text-sm font-bold">{line.pending}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-arena-text-faint">
          Conta só as apostas em que o perfil escolheu este lutador para vencer.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-arena-text-faint">
          Histórico de lutas
        </h2>
        {actionError && <p className="text-xs text-arena-red">{actionError}</p>}
        {appearances.length === 0 ? (
          <p className="text-sm text-arena-text-muted">Esse lutador ainda não aparece em nenhuma luta.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-arena-border bg-arena-surface">
            {appearances.map((appearance) => {
              const details = [
                appearance.result?.method,
                appearance.result?.round ? `Round ${appearance.result.round}` : null,
                appearance.result?.time,
              ]
                .filter(Boolean)
                .join(' · ')

              return (
                <div
                  key={appearance.fight.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-arena-border px-4 py-3 last:border-0"
                >
                  <FighterAvatar
                    name={appearance.opponent.name}
                    photoUrl={appearance.opponent.photoUrl}
                    size={44}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="text-arena-text-faint">vs </span>
                      {appearance.opponent.id ? (
                        <Link
                          to={`/lutadores/${appearance.opponent.id}`}
                          className="font-semibold hover:text-arena-red hover:underline"
                        >
                          {appearance.opponent.name}
                        </Link>
                      ) : (
                        <span className="font-semibold">{appearance.opponent.name}</span>
                      )}
                    </p>
                    <p className="text-xs text-arena-text-faint">
                      {appearance.event ? (
                        <Link
                          to={`/events/${appearance.event.id}`}
                          className="hover:text-arena-text hover:underline"
                        >
                          {appearance.event.name}
                        </Link>
                      ) : (
                        'Evento removido'
                      )}
                      {appearance.event && ` · ${formatEventDate(appearance.event.date)}`}
                      {details && ` · ${details}`}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-arena-blue">
                    {formatAmericanOdd(fighterOdd(appearance))}
                  </span>
                  <ResultBadge appearance={appearance} />
                  {appearance.result && myProfileId && (
                    <Button variant="secondary" onClick={() => setRatingTarget(appearance)}>
                      <Star
                        size={14}
                        className={
                          ratings.some(
                            (r) => r.fightId === appearance.fight.id && r.profileId === myProfileId,
                          )
                            ? 'fill-arena-gold text-arena-gold'
                            : ''
                        }
                      />
                      {ratings.some((r) => r.fightId === appearance.fight.id && r.profileId === myProfileId)
                        ? 'Avaliada'
                        : 'Avaliar'}
                    </Button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void toggleNotable(appearance)}
                      className="rounded-lg p-1.5 text-arena-text-faint hover:bg-arena-surface-hover hover:text-arena-gold"
                      aria-label={
                        notableIds.has(appearance.fight.id)
                          ? 'Tirar dos destaques'
                          : 'Destacar como luta notável'
                      }
                      title={
                        notableIds.has(appearance.fight.id)
                          ? 'Tirar dos destaques'
                          : 'Destacar como luta notável'
                      }
                    >
                      <Star
                        size={18}
                        className={
                          notableIds.has(appearance.fight.id) ? 'fill-arena-gold text-arena-gold' : ''
                        }
                      />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
