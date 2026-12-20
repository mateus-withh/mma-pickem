import { supabase } from '@/lib/supabase'
import { fromRow, fromRows, unwrap } from '@/lib/supabaseHelpers'
import { removeFighterPhoto } from '@/services/fighterPhotoService'
import type { Fight } from '@/types/fight'
import type { Fighter } from '@/types/fighter'
import type { FightResult } from '@/types/fightResult'
import type { FighterRating } from '@/types/fighterRating'
import { computeFighterSheet } from '@/utils/fighterOverall'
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

/** Cartel oficial do lutador, como digitado pelo admin. */
export interface FighterRecordInput {
  wins: number
  losses: number
  draws: number
  noContests: number
}

/** Grava (ou, com null, apaga) o cartel oficial do lutador. */
export async function setFighterRecord(fighterId: string, record: FighterRecordInput | null): Promise<void> {
  const check = (value: number) => Number.isInteger(value) && value >= 0
  if (record && ![record.wins, record.losses, record.draws, record.noContests].every(check)) {
    throw new Error('O cartel deve ter apenas números inteiros, zero ou maiores.')
  }

  const patch = record
    ? {
        record_wins: record.wins,
        record_losses: record.losses,
        record_draws: record.draws,
        record_no_contests: record.noContests,
      }
    : { record_wins: null, record_losses: null, record_draws: null, record_no_contests: null }

  const updated = unwrap(await supabase.from('fighters').update(patch).eq('id', fighterId).select('id'))
  if (!updated || updated.length === 0) throw new Error('Lutador não encontrado.')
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

// ---------------------------------------------------------------------
// Busca de lutadores
// ---------------------------------------------------------------------

export interface FighterDirectoryEntry {
  fighter: Fighter
  /** Categorias em que já lutou no app, da mais recente para a mais antiga. */
  weightClasses: string[]
  fights: number
  wins: number
  losses: number
  draws: number
  noContests: number
  /** Overall (20 a 99) pelas avaliações; null se ainda não foi avaliado. */
  overall: number | null
  /** Data do evento da luta mais recente (AAAA-MM-DD), para ordenar. */
  lastEventDate: string
}

type DirectoryFightRow = {
  fighter_a_id: string | null
  fighter_b_id: string | null
  weight_class: string
  event: { date: string } | null
  result: { outcome: string } | Array<{ outcome: string }> | null
}

/** Todos os lutadores com categoria, cartel no app e Overall, para a página de busca. */
export async function listFighterDirectory(): Promise<FighterDirectoryEntry[]> {
  const [fighters, fightRows, ratingRows] = await Promise.all([
    listFighters(),
    supabase
      .from('fights')
      .select('fighter_a_id, fighter_b_id, weight_class, event:events(date), result:results(outcome)')
      .then((res) => unwrap(res) as unknown as DirectoryFightRow[]),
    supabase
      .from('fighter_ratings')
      .select('*')
      .then((res) => fromRows<FighterRating>(unwrap(res))),
  ])

  const ratingsByFighter = new Map<string, FighterRating[]>()
  for (const rating of ratingRows) {
    const list = ratingsByFighter.get(rating.fighterId) ?? []
    list.push(rating)
    ratingsByFighter.set(rating.fighterId, list)
  }

  // mais recentes primeiro, para a categoria "atual" vir antes
  const sortedFights = [...fightRows].sort((a, b) => (b.event?.date ?? '').localeCompare(a.event?.date ?? ''))

  return fighters.map((fighter) => {
    const entry: FighterDirectoryEntry = {
      fighter,
      weightClasses: [],
      fights: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      noContests: 0,
      overall: computeFighterSheet(ratingsByFighter.get(fighter.id) ?? []).overall,
      lastEventDate: '',
    }

    for (const row of sortedFights) {
      const side = row.fighter_a_id === fighter.id ? 'A' : row.fighter_b_id === fighter.id ? 'B' : null
      if (!side) continue

      entry.fights += 1
      if (!entry.lastEventDate) entry.lastEventDate = row.event?.date ?? ''
      const weightClass = row.weight_class.trim()
      if (weightClass && !entry.weightClasses.includes(weightClass)) entry.weightClasses.push(weightClass)

      const result = Array.isArray(row.result) ? row.result[0] : row.result
      if (!result) continue
      if (result.outcome === 'DRAW') entry.draws += 1
      else if (result.outcome === 'NO_CONTEST') entry.noContests += 1
      else if (result.outcome === `FIGHTER_${side}`) entry.wins += 1
      else entry.losses += 1
    }

    // lutador sem luta (ou em outra categoria) cai na categoria do cadastro
    const registered = fighter.weightClass?.trim()
    if (registered && !entry.weightClasses.includes(registered)) entry.weightClasses.push(registered)

    return entry
  })
}
