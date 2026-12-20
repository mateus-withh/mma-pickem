import type { ButtonHTMLAttributes } from 'react'
import clsx from 'clsx'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ variant = 'secondary', className, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-arena-red uppercase tracking-wider text-white hover:bg-arena-red/85',
        variant === 'secondary' &&
          'border border-arena-border bg-transparent text-arena-text hover:border-arena-text-muted hover:bg-arena-surface-hover',
        variant === 'ghost' && 'text-arena-text-muted hover:bg-arena-surface-hover hover:text-arena-text',
        variant === 'danger' && 'bg-arena-red-dim text-white hover:bg-arena-red-dim/85',
        className,
      )}
      {...props}
    />
  )
}
