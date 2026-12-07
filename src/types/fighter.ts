export interface Fighter {
  id: string
  name: string
  /** Foto (URL pública); ausente = mostra as iniciais. Vale para todas as lutas do lutador. */
  photoUrl?: string
  /** Cartel oficial, digitado pelo admin. Ausente = não informado. */
  recordWins?: number
  recordLosses?: number
  recordDraws?: number
  recordNoContests?: number
  createdAt: string
  updatedAt: string
}
