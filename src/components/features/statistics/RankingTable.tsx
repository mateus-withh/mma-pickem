import type { RankingEntry } from '@/utils/ranking'
import { formatUfcPoints, formatPercent } from '@/utils/currency'
import { Badge } from '@/components/ui/Badge'

interface RankingTableProps {
  entries: RankingEntry[]
  /** Modo compacto: esconde ROI e Vitórias. */
  compact?: boolean
}

export function RankingTable({ entries, compact = false }: RankingTableProps) {
  const head = 'px-3 py-3 font-mono text-xs font-medium uppercase tracking-widest text-arena-text-muted'

  return (
    <div className="overflow-x-auto border-y border-arena-border">
      <table className="w-full text-base">
        <thead>
          <tr className="border-b border-arena-border text-left">
            <th className={head}>#</th>
            <th className={head}>Jogador</th>
            <th className={`${head} text-right`}>Saldo</th>
            <th className={`${head} text-right`}>Lucro/Prejuízo</th>
            {!compact && <th className={`${head} text-right`}>ROI</th>}
            {!compact && <th className={`${head} text-right`}>Vitórias</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, index) => {
            const position = index + 1
            const profit = entry.wallet.profit
            const profitClass =
              profit > 0 ? 'text-arena-green' : profit < 0 ? 'text-[#ff6a4d]' : 'text-arena-text-faint'

            return (
              <tr key={entry.profile.id} className="border-b border-arena-border last:border-0">
                <td
                  className={`px-3 py-4 font-condensed text-4xl font-extrabold leading-none ${
                    position === 1 ? 'text-arena-gold' : 'text-arena-text-muted'
                  }`}
                >
                  {position}
                </td>
                <td className="px-3 py-4">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold">{entry.profile.name}</span>
                    {!entry.profile.active && <Badge tone="muted">Inativo</Badge>}
                  </div>
                </td>
                <td className="px-3 py-4 text-right font-mono text-sm">
                  {formatUfcPoints(entry.wallet.totalBalance)}
                </td>
                <td className={`px-3 py-4 text-right font-mono text-sm ${profitClass}`}>
                  {formatUfcPoints(profit, { showSign: true })}
                </td>
                {!compact && (
                  <td className="px-3 py-4 text-right font-mono text-sm">
                    {formatPercent(entry.wallet.roi)}
                  </td>
                )}
                {!compact && <td className="px-3 py-4 text-right font-mono text-sm">{entry.winsCount}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
