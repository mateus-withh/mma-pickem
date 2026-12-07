import { Star } from 'lucide-react'
import clsx from 'clsx'

interface StarRatingProps {
  value: number | undefined
  /** Sem esta função, as estrelas são só de leitura. */
  onChange?: (value: number | undefined) => void
  size?: number
  label: string
}

/** 1 a 5 estrelas. Clicar na estrela que já está marcada limpa a nota. */
export function StarRating({ value, onChange, size = 20, label }: StarRatingProps) {
  return (
    <div className="flex items-center gap-0.5" role={onChange ? 'radiogroup' : 'img'} aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value !== undefined && star <= Math.round(value)
        const icon = (
          <Star
            size={size}
            className={clsx(filled ? 'fill-arena-gold text-arena-gold' : 'text-arena-text-faint')}
          />
        )
        if (!onChange) return <span key={star}>{icon}</span>
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
            onClick={() => onChange(value === star ? undefined : star)}
            className="rounded p-0.5 transition-transform hover:scale-110"
          >
            {icon}
          </button>
        )
      })}
    </div>
  )
}
