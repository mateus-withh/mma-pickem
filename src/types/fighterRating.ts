/** Atributos avaliados (1 a 5 estrelas). A chave é o nome do campo no app e na tabela. */
export const RATING_ATTRIBUTES = [
  { key: 'grappling', label: 'Grappling', short: 'GRP' },
  { key: 'wrestling', label: 'Wrestling', short: 'WRE' },
  { key: 'striking', label: 'Striking', short: 'STR' },
  { key: 'cardio', label: 'Cardio', short: 'CAR' },
  { key: 'chin', label: 'Queixo (chin)', short: 'CHN' },
  { key: 'aggression', label: 'Agressividade', short: 'AGR' },
  { key: 'fightIq', label: 'Fight IQ', short: 'IQ' },
] as const

export type RatingAttribute = (typeof RATING_ATTRIBUTES)[number]['key']

export type RatingValues = Partial<Record<RatingAttribute, number>>

/** Avaliação de um perfil para um lutador numa luta. Atributo ausente = não avaliado. */
export interface FighterRating extends RatingValues {
  id: string
  fightId: string
  fighterId: string
  profileId: string
  createdAt: string
  updatedAt: string
}

/** Luta destacada ("notável") na página do lutador. */
export interface FighterNotableFight {
  id: string
  fighterId: string
  fightId: string
  createdAt: string
}
