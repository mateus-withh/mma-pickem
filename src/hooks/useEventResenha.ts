import { useCallback, useEffect, useState } from 'react'
import { listResenhaByEvent, type EventResenha } from '@/services/commentService'
import { useSyncStore } from '@/store/syncStore'

const EMPTY: EventResenha = { comments: [], reactions: [] }

/** Comentários e reações de um evento. Recarrega sozinho quando o realtime avisa de qualquer mudança. */
export function useEventResenha(eventId: string | undefined) {
  const [resenha, setResenha] = useState<EventResenha>(EMPTY)
  const syncTick = useSyncStore((state) => state.tick)

  const reload = useCallback(async () => {
    if (!eventId) return
    try {
      setResenha(await listResenhaByEvent(eventId))
    } catch {
      // sem a Resenha o resto da página continua funcionando
    }
  }, [eventId])

  useEffect(() => {
    void reload()
  }, [reload, syncTick])

  return { ...resenha, reload }
}
