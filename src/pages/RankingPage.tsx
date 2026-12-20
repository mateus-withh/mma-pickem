import { useEffect, useState } from 'react'
import { useProfileStore } from '@/store/profileStore'
import { useBetStore } from '@/store/betStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { RankingTable } from '@/components/features/statistics/RankingTable'
import { buildRanking, sortRanking, RANKING_SORT_LABELS } from '@/utils/ranking'
import type { RankingSortKey } from '@/utils/ranking'

const SORT_KEYS: RankingSortKey[] = ['balance', 'profit', 'roi', 'wins']

export function RankingPage() {
  const profiles = useProfileStore((state) => state.profiles)
  const wallets = useProfileStore((state) => state.wallets)
  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)

  const [sortKey, setSortKey] = useState<RankingSortKey>('balance')

  useEffect(() => {
    loadBets()
  }, [loadBets])

  const entries = sortRanking(buildRanking(profiles, wallets, bets), sortKey)

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Temporada 2026"
        title="Ranking"
        description="Classificação entre os jogadores por saldo, lucro, ROI e vitórias."
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
          Ordenar por
        </span>
        {SORT_KEYS.map((key) => (
          <button
            key={key}
            onClick={() => setSortKey(key)}
            className={`rounded-sm border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              sortKey === key
                ? 'border-arena-red bg-arena-red text-white'
                : 'border-arena-border text-arena-text-muted hover:text-arena-text'
            }`}
          >
            {RANKING_SORT_LABELS[key]}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-arena-text-muted">Nenhum perfil cadastrado ainda.</p>
      ) : (
        <RankingTable entries={entries} />
      )}
    </div>
  )
}
