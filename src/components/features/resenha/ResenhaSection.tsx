import { useState, type ComponentProps } from 'react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import clsx from 'clsx'
import { CommentThread } from './CommentThread'

interface ResenhaSectionProps extends ComponentProps<typeof CommentThread> {
  title?: string
  /** Começa aberta (a do evento fica aberta; a de cada luta, fechada). */
  defaultOpen?: boolean
}

/** Bloco recolhível da Resenha, com o contador de comentários no cabeçalho. */
export function ResenhaSection({ title = 'Resenha', defaultOpen = false, ...thread }: ResenhaSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const count = thread.comments.filter((c) => (c.fightId ?? undefined) === thread.fightId).length

  return (
    <div className="mt-2 rounded-2xl border border-arena-border bg-arena-surface">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-sm font-semibold"
      >
        <span className="flex items-center gap-2">
          <MessageCircle size={15} className="text-arena-text-faint" />
          {title}
          {count > 0 && (
            <span className="rounded-full bg-arena-surface-hover px-2 py-0.5 font-mono text-xs text-arena-text-muted">
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={clsx('text-arena-text-faint transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div className="border-t border-arena-border p-4">
          <CommentThread {...thread} />
        </div>
      )}
    </div>
  )
}
