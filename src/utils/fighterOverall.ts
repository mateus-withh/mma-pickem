import { RATING_ATTRIBUTES, type FighterRating, type RatingAttribute } from '@/types/fighterRating'

/** Nota de 1 a 5 estrelas vira 20 a 99 (estilo FIFA): 1★=20, 3★=60, 4★=80, 5★=99. */
export function starsToScore(stars: number): number {
  return Math.min(99, Math.round(stars * 20))
}

export interface FighterSheet {
  /** Média de estrelas (1 a 5) por atributo; null se ninguém avaliou aquele atributo. */
  stars: Record<RatingAttribute, number | null>
  /** Nota de 20 a 99 por atributo; null se ninguém avaliou. */
  scores: Record<RatingAttribute, number | null>
  /** Média das notas dos atributos avaliados; null se não há avaliações. */
  overall: number | null
  /** Quantidade de avaliações (uma por perfil por luta). */
  ratingCount: number
  /** Quantidade de lutas avaliadas. */
  fightsRated: number
}

/** Monta a "ficha" do lutador a partir de todas as avaliações dele. */
export function computeFighterSheet(ratings: FighterRating[]): FighterSheet {
  const stars = {} as Record<RatingAttribute, number | null>
  const scores = {} as Record<RatingAttribute, number | null>

  for (const { key } of RATING_ATTRIBUTES) {
    const values = ratings.map((r) => r[key]).filter((v): v is number => typeof v === 'number')
    const average = values.length > 0 ? values.reduce((sum, v) => sum + v, 0) / values.length : null
    stars[key] = average
    scores[key] = average === null ? null : starsToScore(average)
  }

  const rated = Object.values(scores).filter((v): v is number => v !== null)
  const overall = rated.length > 0 ? Math.round(rated.reduce((sum, v) => sum + v, 0) / rated.length) : null

  return {
    stars,
    scores,
    overall,
    ratingCount: ratings.length,
    fightsRated: new Set(ratings.map((r) => r.fightId)).size,
  }
}

export type ScoreTier = 'elite' | 'great' | 'good' | 'low'

export function scoreTier(score: number): ScoreTier {
  if (score >= 85) return 'elite'
  if (score >= 70) return 'great'
  if (score >= 55) return 'good'
  return 'low'
}

export const TIER_TEXT: Record<ScoreTier, string> = {
  elite: 'text-arena-gold',
  great: 'text-arena-green',
  good: 'text-arena-blue',
  low: 'text-arena-text-muted',
}

export const TIER_BAR: Record<ScoreTier, string> = {
  elite: 'bg-arena-gold',
  great: 'bg-arena-green',
  good: 'bg-arena-blue',
  low: 'bg-arena-text-faint',
}
