import { useState } from 'react'
import clsx from 'clsx'

interface FighterAvatarProps {
  name: string
  photoUrl?: string | null
  /** Lado em px. */
  size?: number
  className?: string
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Foto redonda do lutador; sem foto (ou se o link quebrar) mostra as iniciais. */
export function FighterAvatar({ name, photoUrl, size = 56, className }: FighterAvatarProps) {
  const [failed, setFailed] = useState(false)
  const showPhoto = Boolean(photoUrl) && !failed

  return (
    <div
      className={clsx(
        'shrink-0 overflow-hidden rounded-full border border-arena-border bg-arena-surface-hover',
        'flex items-center justify-center font-bold text-arena-text-muted',
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-label={name}
    >
      {showPhoto ? (
        <img
          src={photoUrl ?? undefined}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </div>
  )
}
