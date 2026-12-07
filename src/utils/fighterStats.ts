import type { Bet } from '@/types/bet'
import type { Profile } from '@/types/profile'
import type { FighterAppearance } from '@/services/fighterService'

export interface FighterRecord {
  /** Lutas cadastradas no app (com ou sem resultado). */
  totalFights: number
  /** Lutas com resultado registrado. */
  decided: number
  wins: number
  losses: number
  draws: number
  noContests: number
  /** Vezes em que entrou como azarão (odd positiva) e venceu. */
  upsetWins: number
  /** Vezes em que entrou como azarão (odd positiva). */
  timesUnderdog: number
}

export function didFighterWin(appearance: FighterAppearance): boolean | null {
  const outcome = appearance.result?.outcome
  if (!outcome || outcome === 'DRAW' || outcome === 'NO_CONTEST') return null
  return outcome === `FIGHTER_${appearance.side}`
}

export function fighterOdd(appearance: FighterAppearance): number {
  return appearance.side === 'A' ? appearance.fight.oddFighterA : appearance.fight.oddFighterB
}

export function computeFighterRecord(appearances: FighterAppearance[]): FighterRecord {
  const record: FighterRecord = {
    totalFights: appearances.length,
    decided: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    noContests: 0,
    upsetWins: 0,
    timesUnderdog: 0,
  }

  for (const appearance of appearances) {
    const isUnderdog = fighterOdd(appearance) > 0
    if (isUnderdog) record.timesUnderdog += 1

    const outcome = appearance.result?.outcome
    if (!outcome) continue
    record.decided += 1

    if (outcome === 'DRAW') record.draws += 1
    else if (outcome === 'NO_CONTEST') record.noContests += 1
    else if (outcome === `FIGHTER_${appearance.side}`) {
      record.wins += 1
      if (isUnderdog) record.upsetWins += 1
    } else record.losses += 1
  }

  return record
}

export interface BettorLine {
  profileId: string
  name: string
  /** Apostas feitas NESTE lutador (em qualquer luta dele). */
  total: number
  won: number
  lost: number
  pending: number
  /** won / (won + lost); null enquanto nenhuma aposta foi liquidada. */
  hitRate: number | null
  /** Lucro ou prejuízo somado das apostas liquidadas neste lutador. */
  net: number
}

/** Como cada perfil se saiu apostando neste lutador. */
export function computeBettorLines(
  appearances: FighterAppearance[],
  bets: Bet[],
  profiles: Profile[],
): BettorLine[] {
  const sideByFight = new Map(appearances.map((a) => [a.fight.id, a.side]))

  return profiles.map((profile) => {
    const mine = bets.filter(
      (bet) => bet.profileId === profile.id && sideByFight.get(bet.fightId) === (bet.selection === 'FIGHTER_A' ? 'A' : 'B'),
    )
    const won = mine.filter((b) => b.status === 'WON')
    const lost = mine.filter((b) => b.status === 'LOST')
    const settled = won.length + lost.length

    return {
      profileId: profile.id,
      name: profile.name,
      total: mine.length,
      won: won.length,
      lost: lost.length,
      pending: mine.filter((b) => b.status === 'PENDING').length,
      hitRate: settled > 0 ? (won.length / settled) * 100 : null,
      net: won.reduce((sum, b) => sum + b.potentialProfit, 0) - lost.reduce((sum, b) => sum + b.stake, 0),
    }
  })
}
