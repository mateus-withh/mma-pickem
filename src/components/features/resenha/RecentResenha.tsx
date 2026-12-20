import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listRecentComments } from '@/services/commentService'
import { useSyncStore } from '@/store/syncStore'
import type { RecentComment } from '@/types/comment'
import type { Profile } from '@/types/profile'
import { formatRelativeTime } from '@/utils/relativeTime'

interface RecentResenhaProps {
  profiles: Profile[]
  myProfileId: string | null
  /** Para onde "Abrir" leva (normalmente o próximo evento). */
  openHref?: string
}

/** Últimos comentários de todos os eventos, como linhas de conversa. Mostra um aviso se não há nenhum. */
export function RecentResenha({ profiles, myProfileId, openHref }: RecentResenhaProps) {
  const [comments, setComments] = useState<RecentComment[]>([])
  const syncTick = useSyncStore((state) => state.tick)

  useEffect(() => {
    let cancelled = false
    listRecentComments(4)
      .then((list) => {
        if (!cancelled) setComments(list)
      })
      .catch(() => {
        // a Resenha é opcional: sem ela o Início continua igual
      })
    return () => {
      cancelled = true
    }
  }, [syncTick])

  return (
    <div>
      <div className="flex items-center justify-between border-t border-arena-border pt-3 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
        <span>02 — Resenha</span>
        {openHref && (
          <Link to={openHref} className="border-b border-arena-text-muted hover:text-arena-text">
            Abrir
          </Link>
        )}
      </div>

      {comments.length === 0 ? (
        <p className="mt-4 text-base text-arena-text-muted">
          Ainda sem papo. Abra um evento e comece a resenha numa luta.
        </p>
      ) : (
        <ul className="mt-1.5">
          {comments.map((comment) => {
            const author = profiles.find((profile) => profile.id === comment.profileId)
            const mine = comment.profileId === myProfileId

            return (
              <li key={comment.id} className="border-b border-arena-border">
                <Link
                  to={`/events/${comment.eventId}`}
                  className="flex gap-3.5 py-3.5 transition-colors hover:text-arena-red"
                >
                  <span className="w-14 shrink-0 pt-1 font-mono text-xs uppercase text-arena-text-muted">
                    {formatRelativeTime(comment.createdAt).replace('há ', '')}
                  </span>
                  <span className="min-w-0 text-base leading-snug">
                    <span className={mine ? 'font-semibold' : 'font-semibold text-arena-gold'}>
                      {author?.name ?? 'Alguém'}
                    </span>{' '}
                    <span className="break-words">{comment.body}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
