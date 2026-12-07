export interface Fighter {
  id: string
  name: string
  /** Foto (URL pública); ausente = mostra as iniciais. Vale para todas as lutas do lutador. */
  photoUrl?: string
  createdAt: string
  updatedAt: string
}
