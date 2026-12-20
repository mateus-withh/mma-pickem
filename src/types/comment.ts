/** Emojis permitidos nas reações (o banco só aceita estes). */
export const REACTION_EMOJIS = ['🔥', '😂', '💀', '👏', '🦓'] as const

export type ReactionEmoji = (typeof REACTION_EMOJIS)[number]

/** Comentário da Resenha: num evento (fightId ausente) ou numa luta. */
export interface Comment {
  id: string
  eventId: string
  fightId?: string
  profileId: string
  body: string
  createdAt: string
}

export interface CommentReaction {
  id: string
  commentId: string
  profileId: string
  emoji: ReactionEmoji
  createdAt: string
}

/** Comentário recente com o nome do evento, para o Dashboard. */
export interface RecentComment extends Comment {
  eventName: string
}
