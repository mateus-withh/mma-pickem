import type { Bet } from '@/types/bet'

export interface BettorStats {
  /** Apostas já decididas (ganhas ou perdidas); anuladas e pendentes não contam. */
  settled: number
  won: number
  /** Taxa de acerto de 0 a 100; null sem apostas decididas. */
  hitRate: number | null
  /** Acertos seguidos, contando a partir da aposta decidida mais recente. */
  streak: number
  /** Apostas em azarão (odd positiva) decididas, e quantas foram ganhas. */
  underdogBets: number
  underdogWins: number
  /** Últimas apostas decididas, da mais antiga para a mais nova. */
  recent: Array<{ id: string; won: boolean; date: string }>
}

function settledAtOf(bet: Bet): string {
  return bet.settledAt ?? bet.updatedAt
}

export function computeBettorStats(bets: Bet[], profileId: string, recentCount = 5): BettorStats {
  const settled = bets
    .filter((bet) => bet.profileId === profileId && (bet.status === 'WON' || bet.status === 'LOST'))
    .sort((a, b) => settledAtOf(b).localeCompare(settledAtOf(a)))

  const won = settled.filter((bet) => bet.status === 'WON').length

  let streak = 0
  for (const bet of settled) {
    if (bet.status !== 'WON') break
    streak += 1
  }

  const underdog = settled.filter((bet) => bet.oddSnapshot > 0)

  return {
    settled: settled.length,
    won,
    hitRate: settled.length > 0 ? (won / settled.length) * 100 : null,
    streak,
    underdogBets: underdog.length,
    underdogWins: underdog.filter((bet) => bet.status === 'WON').length,
    recent: settled
      .slice(0, recentCount)
      .reverse()
      .map((bet) => ({ id: bet.id, won: bet.status === 'WON', date: settledAtOf(bet) })),
  }
}
