import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users } from 'lucide-react'
import clsx from 'clsx'
import { listFighterDirectory, type FighterDirectoryEntry } from '@/services/fighterService'
import { useSyncStore } from '@/store/syncStore'
import { FighterAvatar } from '@/components/features/fights/FighterAvatar'
import { ComingSoon } from '@/components/ui/ComingSoon'
import { TIER_TEXT, scoreTier } from '@/utils/fighterOverall'
import { WEIGHT_CLASSES } from '@/utils/mmaConstants'

type SortKey = 'name' | 'overall' | 'recent' | 'fights'

const SORT_LABELS: Record<SortKey, string> = {
  name: 'Nome (A–Z)',
  overall: 'Maior Overall',
  recent: 'Luta mais recente',
  fights: 'Mais lutas',
}

/** Sem acento e minúsculo: "Poatan" acha "poatã", "ALEX" acha "alex". */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** "Peso Leve (até 70,3 kg)" -> "Peso Leve" */
function shortClass(weightClass: string): string {
  return weightClass.replace(/\s*\(.*\)\s*$/, '')
}

export function FightersPage() {
  const [entries, setEntries] = useState<FighterDirectoryEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [weightClass, setWeightClass] = useState<string | null>(null)
  const [sort, setSort] = useState<SortKey>('name')
  const syncTick = useSyncStore((state) => state.tick)

  useEffect(() => {
    let cancelled = false
    listFighterDirectory()
      .then((list) => {
        if (cancelled) return
        setEntries(list)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Não foi possível carregar os lutadores.')
      })
    return () => {
      cancelled = true
    }
  }, [syncTick])

  // Só mostra as categorias em que existe algum lutador; as conhecidas vêm na ordem de peso.
  const availableClasses = useMemo(() => {
    const present = new Set((entries ?? []).flatMap((entry) => entry.weightClasses))
    const known = WEIGHT_CLASSES.filter((name) => present.has(name))
    const others = [...present].filter((name) => !WEIGHT_CLASSES.includes(name)).sort()
    return [...known, ...others]
  }, [entries])

  const visible = useMemo(() => {
    const wanted = normalize(query)
    const filtered = (entries ?? []).filter(
      (entry) =>
        (!wanted || normalize(entry.fighter.name).includes(wanted)) &&
        (!weightClass || entry.weightClasses.includes(weightClass)),
    )

    return filtered.sort((a, b) => {
      if (sort === 'overall')
        return (b.overall ?? -1) - (a.overall ?? -1) || a.fighter.name.localeCompare(b.fighter.name)
      if (sort === 'recent') return b.lastEventDate.localeCompare(a.lastEventDate)
      if (sort === 'fights') return b.fights - a.fights || a.fighter.name.localeCompare(b.fighter.name)
      return a.fighter.name.localeCompare(b.fighter.name, 'pt-BR')
    })
  }, [entries, query, weightClass, sort])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Lutadores</h1>
        <p className="text-sm text-arena-text-muted">
          Todos os lutadores que já passaram pelos cards do app.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-arena-text-faint"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar lutador pelo nome..."
            aria-label="Buscar lutador"
            className="w-full rounded-xl border border-arena-border bg-arena-surface py-2.5 pl-9 pr-3 text-sm outline-none focus:border-arena-red"
          />
        </div>
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
          aria-label="Ordenar por"
          className="rounded-xl border border-arena-border bg-arena-surface px-3 py-2.5 text-sm outline-none focus:border-arena-red"
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </select>
      </div>

      {availableClasses.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria de peso">
          {[null, ...availableClasses].map((name) => {
            const active = weightClass === name
            return (
              <button
                key={name ?? 'all'}
                type="button"
                onClick={() => setWeightClass(name)}
                aria-pressed={active}
                className={clsx(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-arena-red bg-arena-red/10 text-arena-red'
                    : 'border-arena-border text-arena-text-muted hover:bg-arena-surface-hover hover:text-arena-text',
                )}
              >
                {name === null ? 'Todas' : shortClass(name)}
              </button>
            )
          })}
        </div>
      )}

      {error ? (
        <p className="text-sm text-arena-red">{error}</p>
      ) : entries === null ? (
        <p className="text-sm text-arena-text-muted">Carregando lutadores...</p>
      ) : entries.length === 0 ? (
        <ComingSoon
          icon={Users}
          title="Nenhum lutador ainda"
          description="Os lutadores aparecem aqui assim que as lutas são cadastradas nos eventos."
          phase="Lutadores"
        />
      ) : visible.length === 0 ? (
        <p className="text-sm text-arena-text-muted">Nenhum lutador encontrado com esses filtros.</p>
      ) : (
        <>
          <p className="text-xs text-arena-text-faint">
            {visible.length} {visible.length === 1 ? 'lutador' : 'lutadores'}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((entry) => (
              <Link
                key={entry.fighter.id}
                to={`/lutadores/${entry.fighter.id}`}
                className="group overflow-hidden rounded-2xl border border-arena-border bg-arena-surface transition-colors hover:border-arena-red/50"
              >
                <div className="relative">
                  <FighterAvatar
                    name={entry.fighter.name}
                    photoUrl={entry.fighter.photoUrl}
                    shape="portrait"
                    className="w-full rounded-none border-0 text-5xl transition-transform group-hover:scale-[1.03]"
                  />
                  {entry.overall !== null && (
                    <span
                      className={clsx(
                        'absolute right-2 top-2 rounded-lg bg-black/70 px-2 py-1 font-mono text-lg font-black leading-none',
                        TIER_TEXT[scoreTier(entry.overall)],
                      )}
                      title="Overall"
                    >
                      {entry.overall}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate font-bold leading-tight">{entry.fighter.name}</p>
                  <p className="mt-0.5 truncate text-xs text-arena-text-faint">
                    {entry.weightClasses[0] ? shortClass(entry.weightClasses[0]) : 'Sem categoria'}
                  </p>
                  <p className="mt-1.5 font-mono text-xs text-arena-text-muted">
                    {entry.wins}-{entry.losses}-{entry.draws}
                    <span className="ml-1.5 font-sans text-arena-text-faint">
                      · {entry.fights} {entry.fights === 1 ? 'luta' : 'lutas'}
                    </span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
