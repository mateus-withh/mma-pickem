import type { ReactNode } from 'react'

interface PageHeaderProps {
  /** Linha pequena acima do título (ex: "Histórico · 12 eventos"). */
  kicker?: string
  title: string
  /** Texto de apoio abaixo do título. */
  description?: string
  /** Botões à direita (ex: "Novo evento"). */
  actions?: ReactNode
}

/** Cabeçalho das páginas: linha grossa no topo, etiqueta em mono e título grande em fonte condensada. */
export function PageHeader({ kicker, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t-2 border-arena-text pt-4">
      <div className="min-w-0">
        {kicker && (
          <p className="font-mono text-xs uppercase tracking-widest text-arena-text-muted">{kicker}</p>
        )}
        <h1 className="mt-1.5 break-words font-condensed text-[clamp(44px,6vw,76px)] font-extrabold uppercase leading-[0.9] tracking-tight">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-xl text-base text-arena-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
