import { supabase } from '@/lib/supabase'
import { fromRow, fromRows, unwrap } from '@/lib/supabaseHelpers'
import { removeFighterPhoto } from '@/services/fighterPhotoService'
import type { Fight } from '@/types/fight'
import type { Fighter } from '@/types/fighter'
import type { FightResult } from '@/types/fightResult'
import type { MmaEvent } from '@/types/event'

export async function listFighters(): Promise<Fighter[]> {
  const rows = unwrap(await supabase.from('fighters').select('*').order('name'))
  return fromRows<Fighter>(rows)
}

export async function getFighter(id: string): Promise<Fighter | null> {
  const row = unwrap(await supabase.from('fighters').select('*').eq('id', id).maybeSingle())
  return row ? fromRow<Fighter>(row) : null
}

/**
 * Grava a foto do lutador (vale para todas as lutas dele). Sem mudança, não faz nada.
 * Se a foto antiga estava no nosso Storage, o arquivo é apagado (melhor esforço).
 */
export async function setFighterPhoto(fighterId: string, photoUrl: string | null): Promise<void> {
  const current = await getFighter(fighterId)
  if (!current) return

  const next = photoUrl || null
  if ((current.photoUrl ?? null) === next) return

  unwrap(await supabase.from('fighters').update({ photo_url: next }).eq('id', fighterId).select('id'))
  void removeFighterPhoto(current.photoUrl)
}

// ---------------------------------------------------------------------
// Página do lutador
// ---------------------------------------------------------------------

export interface FighterAppearance {
  fight: Fight
  /** Qual lado da luta este lutador ocupa. */
  side: 'A' | 'B'
  event?: Pick<MmaEvent, 'id' | 'name' | 'date' | 'status'>
  result?: FightResult
  opponent: { id?: string; name: string; photoUrl?: string }
}

type JoinedFighter = { id: string; name: string; photo_url: string | null } | null

type AppearanceRow = Record<string, unknown> & {
  fighter_a_id: string | null
  fighter_b_id: string | null
  event: Pick<MmaEvent, 'id' | 'name' | 'date' | 'status'> | null
  result: Record<string, unknown> | Array<Record<string, unknown>> | null
  fighter_a: JoinedFighter
  fighter_b: JoinedFighter
}

/** Todas as lutas deste lutador (mais recentes primeiro), com evento, resultado e adversário. */
export async function listFighterAppearances(fighterId: string): Promise<FighterAppearance[]> {
  if (!/^[\w-]+$/.test(fighterId)) return []

  const rows = unwrap(
    await supabase
      .from('fights')
      .select(
        '*, event:events(id, name, date, status), result:results(*), ' +
          'fighter_a:fighters!fights_fighter_a_id_fkey(id, name, photo_url), ' +
          'fighter_b:fighters!fights_fighter_b_id_fkey(id, name, photo_url)',
      )
      .or(`fighter_a_id.eq.${fighterId},fighter_b_id.eq.${fighterId}`),
  ) as unknown as AppearanceRow[]

  const appearances = rows.map((row): FighterAppearance => {
    const { event, result, fighter_a, fighter_b, ...fightRow } = row
    const side: 'A' | 'B' = row.fighter_a_id === fighterId ? 'A' : 'B'
    const other = side === 'A' ? fighter_b : fighter_a
    const rawResult = Array.isArray(result) ? result[0] : result

    const fight: Fight = {
      ...fromRow<Fight>(fightRow),
      fighterAPhotoUrl: fighter_a?.photo_url ?? undefined,
      fighterBPhotoUrl: fighter_b?.photo_url ?? undefined,
    }

    return {
      fight,
      side,
      event: event ?? undefined,
      result: rawResult ? fromRow<FightResult>(rawResult) : undefined,
      opponent: {
        id: other?.id,
        name: side === 'A' ? fight.fighterBName : fight.fighterAName,
        photoUrl: other?.photo_url ?? undefined,
      },
    }
  })

  return appearances.sort((a, b) => {
    const byDate = (b.event?.date ?? '').localeCompare(a.event?.date ?? '')
    return byDate !== 0 ? byDate : b.fight.cardPosition - a.fight.cardPosition
  })
}
