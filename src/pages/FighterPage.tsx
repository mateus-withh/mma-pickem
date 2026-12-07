import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Swords } from 'lucide-react'
import { useBetStore } from '@/store/betStore'
import { useProfileStore } from '@/store/profileStore'
import { useMyProfile } from '@/hooks/useMyProfile'
import { getFighter, listFighterAppearances, type FighterAppearance } from '@/services/fighterService'
import type { Fighter } from '@/types/fighter'
import { FighterAvatar } from '@/components/features/fights/FighterAvatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { FighterRecordDialog } from '@/components/features/fights/FighterRecordDialog'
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

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)
  const profiles = useProfileStore((state) => state.profiles)
  const { myProfileId, isAdmin } = useMyProfile()
  const [isEditingRecord, setIsEditingRecord] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    loadBets()
  }, [loadBets])

  // `bets` muda quando o realtime avisa de qualquer alteração: recarrega as lutas junto.
  useEffect(() => {
    if (!fighterId) return
    let cancelled = false
    setError(null)
    Promise.all([getFighter(fighterId), listFighterAppearances(fighterId)])
      .then(([found, list]) => {
        if (cancelled) return
        setFighter(found)
        setAppearances(list)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o lutador.')
        setFighter(null)
      })
    return () => {
      cancelled = true
    }
  }, [fighterId, bets, reloadKey])

  const record = useMemo(() => computeFighterRecord(appearances), [appearances])
  const activeProfiles = profiles.filter((p) => p.active)
  const bettors = useMemo(
    () => computeBettorLines(appearances, bets, activeProfiles),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appearances, bets, profiles],
  )

  const back = (
    <Link
      to="/events"
      className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
    >
      <ArrowLeft size={15} /> Voltar para eventos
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
  const hasOfficialRecord = fighter.recordWins !== undefined && fighter.recordLosses !== undefined
  const officialRecordLabel = `${fighter.recordWins ?? 0}-${fighter.recordLosses ?? 0}-${fighter.recordDraws ?? 0}`
  const officialNoContests = fighter.recordNoContests ?? 0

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
            {hasOfficialRecord && (
              <p className="mt-3 text-sm text-arena-text-muted">
                Cartel oficial:{' '}
                <span className="font-mono text-2xl font-extrabold text-arena-text">
                  {officialRecordLabel}
                </span>
                {officialNoContests > 0 && <span> · {officialNoContests} NC</span>}
              </p>
            )}
            <p
              className={
                hasOfficialRecord
                  ? 'mt-1 text-xs text-arena-text-faint'
                  : 'mt-3 text-sm text-arena-text-muted'
              }
            >
              Nas apostas do app:{' '}
              <span className="font-mono font-bold text-arena-text">{appRecordLabel}</span>
              {record.noContests > 0 && <span> · {record.noContests} NC</span>}
            </p>
            {isAdmin && (
              <Button variant="secondary" className="mt-3" onClick={() => setIsEditingRecord(true)}>
                <Pencil size={14} /> {hasOfficialRecord ? 'Editar cartel' : 'Cadastrar cartel'}
              </Button>
            )}
          </div>
        </div>
      </section>

      {isAdmin && isEditingRecord && (
        <FighterRecordDialog
          fighter={fighter}
          onClose={() => setIsEditingRecord(false)}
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
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
