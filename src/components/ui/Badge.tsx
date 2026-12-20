import type { ReactNode } from 'react'
import clsx from 'clsx'

interface BadgeProps {
  children: ReactNode
  tone?: 'green' | 'red' | 'muted' | 'gold'
}

export function Badge({ children, tone = 'muted' }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider',
        tone === 'green' && 'border-arena-green/40 text-arena-green',
        tone === 'red' && 'border-arena-red/50 text-[#ff6a4d]',
        tone === 'gold' && 'border-arena-gold/40 text-arena-gold',
        tone === 'muted' && 'border-arena-border text-arena-text-muted',
      )}
    >
      {children}
    </span>
  )
}
