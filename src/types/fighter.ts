export interface Fighter {
  id: string
  name: string
  /** Foto (URL pública); ausente = mostra as iniciais. Vale para todas as lutas do lutador. */
  photoUrl?: string
  /** Categoria de peso do lutador, mesmo sem lutas no app (vem do cadastro/ranking do UFC). */
  weightClass?: string
  createdAt: string
  updatedAt: string
}
