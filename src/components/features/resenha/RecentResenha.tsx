import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { listRecentComments } from '@/services/commentService'
import { useSyncStore } from '@/store/syncStore'
import type { RecentComment } from '@/types/comment'
import type { Profile } from '@/types/profile'
import { formatRelativeTime } from '@/utils/relativeTime'

/** Últimos comentários de todos os eventos, no Dashboard. Some sozinho se não há nenhum. */
export function RecentResenha({ profiles }: { profiles: Profile[] }) {
  const [comments, setComments] = useState<RecentComment[]>([])
  const syncTick = useSyncStore((state) => state.tick)

  useEffect(() => {
    let cancelled = false
    listRecentComments(5)
      .then((list) => {
        if (!cancelled) setComments(list)
      })
      .catch(() => {
        // a Resenha é opcional: sem ela o Dashboard continua igual
      })
    return () => {
      cancelled = true
    }
  }, [syncTick])

  if (comments.length === 0) return null

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-arena-text-faint">Resenha recente</h2>
      <div className="overflow-hidden rounded-2xl border border-arena-border bg-arena-surface">
        {comments.map((comment) => (
          <Link
            key={comment.id}
            to={`/events/${comment.eventId}`}
            className="flex items-start gap-3 border-b border-arena-border px-4 py-3 transition-colors last:border-0 hover:bg-arena-surface-hover"
          >
            <MessageCircle size={16} className="mt-0.5 shrink-0 text-arena-text-faint" />
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <span className="font-semibold">
                  {profiles.find((p) => p.id === comment.profileId)?.name ?? 'Alguém'}
                </span>
                <span className="text-arena-text-muted"> · {comment.body}</span>
              </p>
              <p className="mt-0.5 truncate text-xs text-arena-text-faint">
                {comment.eventName} · {formatRelativeTime(comment.createdAt)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
