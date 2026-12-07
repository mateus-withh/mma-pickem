import { supabase } from '@/lib/supabase'
import { fromRows, unwrap } from '@/lib/supabaseHelpers'
import { generateId } from '@/utils/id'
import {
  RATING_ATTRIBUTES,
  type FighterNotableFight,
  type FighterRating,
  type RatingValues,
} from '@/types/fighterRating'

export const MAX_NOTABLE_FIGHTS = 5

export async function listRatingsForFighter(fighterId: string): Promise<FighterRating[]> {
  const rows = unwrap(await supabase.from('fighter_ratings').select('*').eq('fighter_id', fighterId))
  return fromRows<FighterRating>(rows)
}

export interface SaveRatingInput {
  fightId: string
  fighterId: string
  profileId: string
  values: RatingValues
}

/** Cria ou atualiza a avaliação do perfil para o lutador nessa luta. Atributo sem valor fica "não avaliado". */
export async function saveRating(input: SaveRatingInput): Promise<void> {
  const columns: Record<string, number | null> = {}
  let rated = 0
  for (const { key } of RATING_ATTRIBUTES) {
    const value = input.values[key]
    if (value !== undefined && (!Number.isInteger(value) || value < 1 || value > 5)) {
      throw new Error('As notas vão de 1 a 5 estrelas.')
    }
    if (value !== undefined) rated += 1
    // fightIq -> fight_iq
    columns[key === 'fightIq' ? 'fight_iq' : key] = value ?? null
  }
  if (rated === 0) throw new Error('Avalie pelo menos um atributo.')

  unwrap(
    await supabase
      .from('fighter_ratings')
      .upsert(
        {
          fight_id: input.fightId,
          fighter_id: input.fighterId,
          profile_id: input.profileId,
          ...columns,
        },
        { onConflict: 'fight_id,fighter_id,profile_id', ignoreDuplicates: false },
      )
      .select('id'),
  )
}

export async function deleteRating(ratingId: string): Promise<void> {
  unwrap(await supabase.from('fighter_ratings').delete().eq('id', ratingId).select('id'))
}

export async function listNotableFights(fighterId: string): Promise<FighterNotableFight[]> {
  const rows = unwrap(await supabase.from('fighter_notable_fights').select('*').eq('fighter_id', fighterId))
  return fromRows<FighterNotableFight>(rows)
}

/** Destaca a luta (no máximo 5 por lutador; o banco recusa a sexta) ou tira o destaque. */
export async function setNotableFight(fighterId: string, fightId: string, notable: boolean): Promise<void> {
  if (notable) {
    unwrap(
      await supabase
        .from('fighter_notable_fights')
        .insert({ id: generateId(), fighter_id: fighterId, fight_id: fightId })
        .select('id'),
    )
  } else {
    unwrap(
      await supabase
        .from('fighter_notable_fights')
        .delete()
        .eq('fighter_id', fighterId)
        .eq('fight_id', fightId)
        .select('id'),
    )
  }
}
