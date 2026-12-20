import { useState } from 'react'
import { Send, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import type { Comment, CommentReaction, ReactionEmoji } from '@/types/comment'
import { REACTION_EMOJIS } from '@/types/comment'
import type { Profile } from '@/types/profile'
import { MAX_COMMENT_LENGTH, addComment, deleteComment, setReaction } from '@/services/commentService'
import { formatRelativeTime } from '@/utils/relativeTime'

interface CommentThreadProps {
  eventId: string
  /** Vazio = Resenha do evento; com valor = Resenha daquela luta. */
  fightId?: string
  comments: Comment[]
  reactions: CommentReaction[]
  profiles: Profile[]
  /** Perfil do login atual; sem ele só dá para ler. */
  myProfileId: string | null
  isAdmin: boolean
  /** Chamado depois de qualquer mudança, para recarregar. */
  onChanged: () => void
  placeholder?: string
}

export function CommentThread({
  eventId,
  fightId,
  comments,
  reactions,
  profiles,
  myProfileId,
  isAdmin,
  onChanged,
  placeholder = 'Mande a sua opinião...',
}: CommentThreadProps) {
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const thread = comments.filter((comment) => (comment.fightId ?? undefined) === fightId)
  const nameOf = (profileId: string) => profiles.find((p) => p.id === profileId)?.name ?? 'Alguém'

  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir.')
    }
  }

  async function handleSend() {
    if (!myProfileId || isSending) return
    setIsSending(true)
    await run(async () => {
      await addComment({ eventId, fightId, profileId: myProfileId, body: draft })
      setDraft('')
    })
    setIsSending(false)
  }

  return (
    <div className="space-y-3">
      {thread.length === 0 ? (
        <p className="text-sm text-arena-text-faint">Ninguém falou nada ainda. Comece a resenha!</p>
      ) : (
        <ul className="space-y-2.5">
          {thread.map((comment) => {
            const mine = comment.profileId === myProfileId
            const canDelete = mine || isAdmin
            const commentReactions = reactions.filter((r) => r.commentId === comment.id)

            return (
              <li
                key={comment.id}
                className={clsx(
                  'rounded-xl border px-3.5 py-2.5',
                  mine ? 'border-arena-red/30 bg-arena-red/5' : 'border-arena-border bg-arena-bg/50',
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-arena-text">
                    {nameOf(comment.profileId)}
                    {mine && <span className="ml-1.5 font-normal text-arena-text-faint">você</span>}
                  </span>
                  <span className="flex items-center gap-1.5 text-arena-text-faint">
                    {formatRelativeTime(comment.createdAt)}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void run(() => deleteComment(comment.id))}
                        className="rounded p-1 hover:bg-arena-red/10 hover:text-arena-red"
                        aria-label="Apagar comentário"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </span>
                </div>

                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REACTION_EMOJIS.map((emoji: ReactionEmoji) => {
                    const withEmoji = commentReactions.filter((r) => r.emoji === emoji)
                    const reactedByMe = withEmoji.some((r) => r.profileId === myProfileId)
                    if (withEmoji.length === 0 && !myProfileId) return null

                    return (
                      <button
                        key={emoji}
                        type="button"
                        disabled={!myProfileId}
                        title={withEmoji.map((r) => nameOf(r.profileId)).join(', ') || undefined}
                        onClick={() =>
                          myProfileId &&
                          void run(() => setReaction(comment.id, myProfileId, emoji, !reactedByMe))
                        }
                        className={clsx(
                          'rounded-full border px-2 py-0.5 text-xs transition-colors',
                          reactedByMe
                            ? 'border-arena-red/50 bg-arena-red/15'
                            : withEmoji.length > 0
                              ? 'border-arena-border bg-arena-surface-hover'
                              : 'border-transparent text-arena-text-faint opacity-60 hover:border-arena-border hover:opacity-100',
                        )}
                        aria-pressed={reactedByMe}
                      >
                        {emoji}
                        {withEmoji.length > 0 && <span className="ml-1 font-mono">{withEmoji.length}</span>}
                      </button>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {myProfileId ? (
        <div>
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault()
                  void handleSend()
                }
              }}
              rows={2}
              maxLength={MAX_COMMENT_LENGTH}
              placeholder={placeholder}
              aria-label="Escrever comentário"
              className="min-h-[2.75rem] flex-1 resize-y rounded-xl border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
            />
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isSending || draft.trim() === ''}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-arena-red px-4 text-sm font-semibold text-white transition-colors hover:bg-arena-red/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={14} /> Enviar
            </button>
          </div>
          <p className="mt-1 text-[11px] text-arena-text-faint">Ctrl + Enter também envia.</p>
        </div>
      ) : (
        <p className="text-xs text-arena-text-faint">
          Seu login ainda não está vinculado a um perfil, então você só consegue ler a resenha.
        </p>
      )}

      {error && <p className="text-xs text-arena-red">{error}</p>}
    </div>
  )
}
