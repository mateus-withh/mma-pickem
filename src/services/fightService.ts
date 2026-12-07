import { supabase } from '@/lib/supabase'
import { fromRow, toRow, unwrap } from '@/lib/supabaseHelpers'
import { generateId } from '@/utils/id'
import { isValidAmericanOdd } from '@/utils/odds'
import { setFighterPhoto } from '@/services/fighterService'
import type { Fight } from '@/types/fight'

/** A foto vem do cadastro do lutador (join), não da luta. */
const FIGHT_SELECT =
  '*, fighter_a:fighters!fights_fighter_a_id_fkey(photo_url), fighter_b:fighters!fights_fighter_b_id_fkey(photo_url)'

type FightRowWithFighters = Record<string, unknown> & {
  fighter_a?: { photo_url: string | null } | null
  fighter_b?: { photo_url: string | null } | null
}

function toFight(row: FightRowWithFighters): Fight {
  const { fighter_a, fighter_b, ...fightRow } = row
  return {
    ...fromRow<Fight>(fightRow),
    fighterAPhotoUrl: fighter_a?.photo_url ?? undefined,
    fighterBPhotoUrl: fighter_b?.photo_url ?? undefined,
  }
}

export async function listFightsByEvent(eventId: string): Promise<Fight[]> {
  const rows = unwrap(
    await supabase.from('fights').select(FIGHT_SELECT).eq('event_id', eventId).order('card_position'),
  ) as unknown as FightRowWithFighters[]
  return rows.map(toFight)
}

export interface CreateFightInput {
  eventId: string
  fighterAName: string
  fighterBName: string
  weightClass: string
  rounds: 3 | 5
  cardPosition: number
  isMainEvent: boolean
  isCoMainEvent: boolean
  isTitleFight: boolean
  oddFighterA: number
  oddFighterB: number
  /** Foto do lutador (Storage ou link externo); fica salva no cadastro do lutador. null remove a foto. */
  fighterAPhotoUrl?: string | null
  fighterBPhotoUrl?: string | null
}

function assertValidFightInput(input: CreateFightInput | UpdateFightInput): void {
  if (input.fighterAName !== undefined && !input.fighterAName.trim()) {
    throw new Error('O nome do Lutador A é obrigatório.')
  }
  if (input.fighterBName !== undefined && !input.fighterBName.trim()) {
    throw new Error('O nome do Lutador B é obrigatório.')
  }
  if (
    input.fighterAName !== undefined &&
    input.fighterBName !== undefined &&
    input.fighterAName.trim().toLowerCase() === input.fighterBName.trim().toLowerCase()
  ) {
    throw new Error('Lutador A e Lutador B não podem ser o mesmo lutador.')
  }
  if (input.oddFighterA !== undefined && !isValidAmericanOdd(input.oddFighterA)) {
    throw new Error('A odd do Lutador A deve ser uma odd americana válida (ex: -150, +130).')
  }
  if (input.oddFighterB !== undefined && !isValidAmericanOdd(input.oddFighterB)) {
    throw new Error('A odd do Lutador B deve ser uma odd americana válida (ex: -150, +130).')
  }
}

/**
 * No máximo uma luta Main Event e uma Co-Main por evento: ao marcar uma nova,
 * o próprio banco desmarca as demais (trigger trg_fights_highlight).
 */
export async function createFight(input: CreateFightInput): Promise<Fight> {
  assertValidFightInput(input)

  const { fighterAPhotoUrl, fighterBPhotoUrl, ...fightInput } = input
  const row = unwrap(
    await supabase
      .from('fights')
      .insert({
        ...toRow(fightInput),
        id: generateId(),
        fighter_a_name: input.fighterAName.trim(),
        fighter_b_name: input.fighterBName.trim(),
      })
      .select()
      .single(),
  )

  // o banco já achou (ou criou) os lutadores pelo nome; agora grava as fotos
  const created = fromRow<Fight>(row)
  await syncPhotos(created, fighterAPhotoUrl, fighterBPhotoUrl)
  return created
}

async function syncPhotos(
  fight: Pick<Fight, 'fighterAId' | 'fighterBId'>,
  photoA: string | null | undefined,
  photoB: string | null | undefined,
): Promise<void> {
  if (photoA !== undefined && fight.fighterAId) await setFighterPhoto(fight.fighterAId, photoA)
  if (photoB !== undefined && fight.fighterBId) await setFighterPhoto(fight.fighterBId, photoB)
}

export type UpdateFightInput = Partial<Omit<CreateFightInput, 'eventId'>>

export async function updateFight(id: string, changes: UpdateFightInput): Promise<void> {
  assertValidFightInput(changes)

  const { fighterAPhotoUrl, fighterBPhotoUrl, ...fightChanges } = changes
  const patch: Omit<UpdateFightInput, 'fighterAPhotoUrl' | 'fighterBPhotoUrl'> = { ...fightChanges }
  if (patch.fighterAName !== undefined) patch.fighterAName = patch.fighterAName.trim()
  if (patch.fighterBName !== undefined) patch.fighterBName = patch.fighterBName.trim()

  const updated = unwrap(
    await supabase.from('fights').update(toRow(patch)).eq('id', id).select('id, fighter_a_id, fighter_b_id'),
  )
  if (!updated || updated.length === 0) throw new Error('Luta não encontrada.')

  await syncPhotos(fromRow<Fight>(updated[0]), fighterAPhotoUrl, fighterBPhotoUrl)
}

/** O banco bloqueia a exclusão de uma luta que já tem apostas. */
export async function deleteFight(id: string): Promise<void> {
  const { error } = await supabase.from('fights').delete().eq('id', id)
  if (error) {
    throw new Error(
      error.code === '23503'
        ? 'Não é possível excluir esta luta: já existem apostas nela.'
        : error.message,
    )
  }
}
