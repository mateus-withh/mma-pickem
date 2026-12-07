export interface Fight {
  id: string
  eventId: string
  fighterAName: string
  fighterBName: string
  /** Lutadores cadastrados (tabela fighters); o banco vincula pelo nome. */
  fighterAId?: string
  fighterBId?: string
  /** Foto do lutador (vem do cadastro do lutador); ausente = mostra as iniciais. */
  fighterAPhotoUrl?: string
  fighterBPhotoUrl?: string
  weightClass: string
  rounds: 3 | 5
  /** Posição no card — números menores lutam mais cedo (1 = abertura). */
  cardPosition: number
  isMainEvent: boolean
  isCoMainEvent: boolean
  isTitleFight: boolean
  /** Odd americana do Lutador A no momento do cadastro (ex: -150, +130). */
  oddFighterA: number
  oddFighterB: number
  createdAt: string
  updatedAt: string
}
