import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Profile } from '@/types/profile'
import type { WalletSummary } from '@/types/wallet'
import { formatUfcPoints } from '@/utils/currency'
import { Badge } from '@/components/ui/Badge'

interface ProfileCardProps {
  profile: Profile
  wallet?: WalletSummary
  actions?: ReactNode
  /** Quando informado, mostra um link "Ver estatísticas completas" no rodapé do card. */
  statsHref?: string
  /** Este perfil é o do login atual? Mostra o selo "Você". */
  isMe?: boolean
}

const labelClass = 'font-mono text-[11px] uppercase tracking-widest text-arena-text-muted'

export function ProfileCard({ profile, wallet, actions, statsHref, isMe = false }: ProfileCardProps) {
  const profit = wallet?.profit ?? 0
  const profitClass =
    profit > 0 ? 'text-arena-green' : profit < 0 ? 'text-[#ff6a4d]' : 'text-arena-text-muted'

  return (
    <div
      className={`rounded-md border bg-arena-surface p-5 ${isMe ? 'border-arena-text-muted' : 'border-arena-border'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-condensed text-3xl font-extrabold uppercase leading-none">{profile.name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone={profile.active ? 'green' : 'muted'}>{profile.active ? 'Ativo' : 'Inativo'}</Badge>
            {isMe && <Badge tone="gold">Você</Badge>}
          </div>
        </div>
        {actions}
      </div>

      <div className="mt-5">
        <p className={labelClass}>Saldo</p>
        <p className="font-condensed text-5xl font-extrabold leading-none text-arena-gold">
          {formatUfcPoints(wallet?.totalBalance ?? profile.initialBalance)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-arena-border pt-3">
        <div>
          <p className={labelClass}>Disponível</p>
          <p className="mt-0.5 font-mono text-sm font-semibold">
            {formatUfcPoints(wallet?.availableBalance ?? profile.initialBalance)}
          </p>
        </div>
        <div>
          <p className={labelClass}>Pendente</p>
          <p className="mt-0.5 font-mono text-sm font-semibold">
            {formatUfcPoints(wallet?.pendingPoints ?? 0)}
          </p>
        </div>
        <div>
          <p className={labelClass}>Lucro</p>
          <p className={`mt-0.5 font-mono text-sm font-semibold ${profitClass}`}>
            {formatUfcPoints(profit, { showSign: true })}
          </p>
        </div>
      </div>

      {statsHref && (
        <Link
          to={statsHref}
          className="mt-4 inline-block border-b border-arena-text text-sm font-medium hover:border-arena-red hover:text-arena-red"
        >
          Ver estatísticas completas
        </Link>
      )}
    </div>
  )
}
