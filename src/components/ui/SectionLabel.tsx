import type { ReactNode } from 'react'

interface SectionLabelProps {
  children: ReactNode
  /** Conteúdo à direita (link, contador...). */
  aside?: ReactNode
}

/** Etiqueta de seção: linha fina e texto em mono, como nas seções numeradas do Início. */
export function SectionLabel({ children, aside }: SectionLabelProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-arena-border pt-3 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
      <span>{children}</span>
      {aside}
    </div>
  )
}
