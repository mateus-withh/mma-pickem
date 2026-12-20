import { Link } from 'react-router-dom'
import type { Bet } from '@/types/bet'
import type { Profile } from '@/types/profile'
import type { WalletSummary } from '@/types/wallet'
import { computeBettorStats, type BettorStats } from '@/utils/betStats'

interface ScoreTapeProps {
  profiles: Profile[]
  wallets: Record<string, WalletSummary>
  bets: Bet[]
  myProfileId: string | null
}

const points = (value: number) => Math.round(value).toLocaleString('pt-BR')

function balanceOf(profile: Profile, wallets: Record<string, WalletSummary>): number {
  return wallets[profile.id]?.totalBalance ?? profile.initialBalance
}

function rate(stats: BettorStats): string {
  return stats.hitRate === null ? '—' : `${Math.round(stats.hitRate)}%`
}

function Side({
  profile,
  balance,
  leader,
  align,
}: {
  profile: Profile
  balance: number
  leader: boolean
  align: 'left' | 'right'
}) {
  return (
    <div className={align === 'right' ? 'text-right' : undefined}>
      <Link
        to={`/perfis/${profile.id}`}
        className={`text-sm font-semibold uppercase tracking-widest hover:underline ${
          leader ? 'text-arena-gold' : 'text-arena-text-muted'
        }`}
      >
        {profile.name}
        {leader ? ' · 1º' : ''}
      </Link>
      <p
        className={`font-condensed text-6xl font-extrabold leading-[0.9] sm:text-7xl ${
          leader ? 'text-arena-gold' : ''
        }`}
      >
        {points(balance)}
      </p>
    </div>
  )
}

/** Placar de vocês dois, no estilo "tale of the tape": saldos frente a frente e estatísticas espelhadas. */
export function ScoreTape({ profiles, wallets, bets, myProfileId }: ScoreTapeProps) {
  const ranked = [...profiles].sort((a, b) => balanceOf(b, wallets) - balanceOf(a, wallets))
  if (ranked.length === 0) return null

  const top = ranked.slice(0, 2)
  // quem está logado fica à esquerda
  const [left, right] = top.length === 2 && top[1].id === myProfileId ? [top[1], top[0]] : [top[0], top[1]]
  const leaderId = ranked[0].id

  const leftBalance = balanceOf(left, wallets)
  const rightBalance = right ? balanceOf(right, wallets) : 0
  const total = leftBalance + rightBalance
  const leftShare = right && total > 0 ? Math.min(Math.max((leftBalance / total) * 100, 4), 96) : 100
  const diff = right ? Math.abs(leftBalance - rightBalance) : 0

  const leftStats = computeBettorStats(bets, left.id)
  const rightStats = right ? computeBettorStats(bets, right.id) : null

  const rows: Array<{ label: string; left: string; right: string }> = [
    { label: 'Acertos', left: rate(leftStats), right: rightStats ? rate(rightStats) : '' },
    {
      label: 'Sequência',
      left: String(leftStats.streak),
      right: rightStats ? String(rightStats.streak) : '',
    },
    {
      label: 'Zebras',
      left: String(leftStats.underdogWins),
      right: rightStats ? String(rightStats.underdogWins) : '',
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between border-t border-arena-border pt-3 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
        <span>01 — Placar</span>
        <Link to="/ranking" className="border-b border-arena-text-muted hover:text-arena-text">
          Ranking completo
        </Link>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <Side profile={left} balance={leftBalance} leader={left.id === leaderId && !!right} align="left" />
        {right && (
          <Side profile={right} balance={rightBalance} leader={right.id === leaderId} align="right" />
        )}
      </div>

      {right && (
        <>
          <div className="my-4 flex h-2" role="img" aria-label={`Diferença de ${points(diff)} pontos`}>
            <div className="bg-arena-red" style={{ width: `${leftShare}%` }} />
            <div className="w-0.5 bg-arena-bg" />
            <div className="flex-1 bg-arena-gold" />
          </div>
          <p className="text-center font-mono text-xs uppercase text-arena-text-muted">
            {diff === 0 ? 'Empatados' : `${points(diff)} pontos de diferença`}
          </p>

          <div className="mt-5 font-mono text-sm">
            {rows.map((row, index) => (
              <div
                key={row.label}
                className={`flex items-center justify-between border-t border-arena-border py-2.5 ${
                  index === rows.length - 1 ? 'border-b' : ''
                }`}
              >
                <span className="font-semibold">{row.left}</span>
                <span className="text-xs uppercase tracking-widest text-arena-text-muted">{row.label}</span>
                <span className="font-semibold">{row.right}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
