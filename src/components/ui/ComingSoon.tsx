import type { LucideIcon } from 'lucide-react'

interface ComingSoonProps {
  icon: LucideIcon
  title: string
  description: string
  phase: string
}

/** Estado vazio: linha tracejada, título condensado e o texto de apoio. */
export function ComingSoon({ icon: Icon, title, description, phase }: ComingSoonProps) {
  return (
    <div className="flex flex-col items-start border-y border-dashed border-arena-border px-1 py-14">
      <Icon size={22} className="mb-4 text-arena-text-muted" />
      <h2 className="font-condensed text-3xl font-extrabold uppercase leading-none">{title}</h2>
      <p className="mt-2 max-w-md text-base text-arena-text-muted">{description}</p>
      <span className="mt-4 font-mono text-xs uppercase tracking-widest text-arena-text-faint">{phase}</span>
    </div>
  )
}
