import { useState } from 'react'
import clsx from 'clsx'

interface FighterAvatarProps {
  name: string
  photoUrl?: string | null
  /** Lado em px. Omita (e passe o tamanho por className) para um avatar responsivo. */
  size?: number
  className?: string
  /** 'circle' (padrão) ou 'portrait' (retângulo em pé, 4:5). */
  shape?: 'circle' | 'portrait'
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Foto redonda do lutador; sem foto (ou se o link quebrar) mostra as iniciais. */
export function FighterAvatar({ name, photoUrl, size, className, shape = 'circle' }: FighterAvatarProps) {
  const [failed, setFailed] = useState(false)
  const showPhoto = Boolean(photoUrl) && !failed

  return (
    <div
      className={clsx(
        'shrink-0 overflow-hidden border border-arena-border bg-arena-surface-hover',
        'flex items-center justify-center font-bold text-arena-text-muted',
        shape === 'circle' ? 'rounded-full' : 'aspect-[4/5] rounded-2xl',
        !size && 'text-4xl',
        className,
      )}
      style={size ? { width: size, height: size, fontSize: size * 0.34 } : undefined}
      aria-label={name}
    >
      {showPhoto ? (
        <img
          src={photoUrl ?? undefined}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={clsx('h-full w-full object-cover', shape === 'portrait' && 'object-top')}
        />
      ) : (
        initials(name)
      )}
    </div>
  )
}
