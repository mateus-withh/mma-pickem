import { supabase } from '@/lib/supabase'
import { fromRow, fromRows, unwrap } from '@/lib/supabaseHelpers'
import type { Comment, CommentReaction, ReactionEmoji, RecentComment } from '@/types/comment'

export const MAX_COMMENT_LENGTH = 500

export interface EventResenha {
  comments: Comment[]
  reactions: CommentReaction[]
}

/** Todos os comentários e reações de um evento (das lutas e do evento em si), do mais antigo ao mais novo. */
export async function listResenhaByEvent(eventId: string): Promise<EventResenha> {
  const [commentRows, reactionRows] = await Promise.all([
    supabase
      .from('comments')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at')
      .then((res) => unwrap(res)),
    supabase
      .from('comment_reactions')
      .select('*, comments!inner(event_id)')
      .eq('comments.event_id', eventId)
      .then((res) => unwrap(res)),
  ])

  return {
    comments: fromRows<Comment>(commentRows),
    reactions: fromRows<CommentReaction>(reactionRows),
  }
}

export interface AddCommentInput {
  eventId: string
  /** Vazio = comentário do evento. */
  fightId?: string
  profileId: string
  body: string
}

export async function addComment(input: AddCommentInput): Promise<void> {
  const body = input.body.trim()
  if (!body) throw new Error('Escreva alguma coisa antes de enviar.')
  if (body.length > MAX_COMMENT_LENGTH) {
    throw new Error(`O comentário pode ter no máximo ${MAX_COMMENT_LENGTH} caracteres.`)
  }

  unwrap(
    await supabase
      .from('comments')
      .insert({
        event_id: input.eventId,
        fight_id: input.fightId ?? null,
        profile_id: input.profileId,
        body,
      })
      .select('id'),
  )
}

export async function deleteComment(commentId: string): Promise<void> {
  unwrap(await supabase.from('comments').delete().eq('id', commentId).select('id'))
}

/** Liga ou desliga a reação do perfil naquele comentário. */
export async function setReaction(
  commentId: string,
  profileId: string,
  emoji: ReactionEmoji,
  active: boolean,
): Promise<void> {
  if (active) {
    unwrap(
      await supabase
        .from('comment_reactions')
        .insert({ comment_id: commentId, profile_id: profileId, emoji })
        .select('id'),
    )
  } else {
    unwrap(
      await supabase
        .from('comment_reactions')
        .delete()
        .eq('comment_id', commentId)
        .eq('profile_id', profileId)
        .eq('emoji', emoji)
        .select('id'),
    )
  }
}

/** Últimos comentários de todos os eventos, para o Dashboard. */
export async function listRecentComments(limit = 5): Promise<RecentComment[]> {
  const rows = unwrap(
    await supabase
      .from('comments')
      .select('*, event:events(name)')
      .order('created_at', { ascending: false })
      .limit(limit),
  ) as unknown as Array<Record<string, unknown> & { event: { name: string } | null }>

  return rows.map(({ event, ...row }) => ({
    ...fromRow<Comment>(row),
    eventName: event?.name ?? 'Evento removido',
  }))
}
