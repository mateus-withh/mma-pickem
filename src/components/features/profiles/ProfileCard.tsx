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

export function ProfileCard({ profile, wallet, actions, statsHref, isMe = false }: ProfileCardProps) {
  const profit = wallet?.profit ?? 0
  const profitTone = profit > 0 ? 'green' : profit < 0 ? 'red' : 'muted'

  return (
    <div
      className={`rounded-2xl border bg-arena-surface p-5 ${isMe ? 'border-arena-red/40' : 'border-arena-border'}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full bg-arena-surface-hover text-lg font-extrabold ${isMe ? 'ring-2 ring-arena-red' : ''}`}
          >
            {profile.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold leading-tight">{profile.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone={profile.active ? 'green' : 'muted'}>
                {profile.active ? 'Ativo' : 'Inativo'}
              </Badge>
              {isMe && <Badge tone="gold">Você</Badge>}
            </div>
          </div>
        </div>
        {actions}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-arena-bg/60 py-2">
          <p className="text-[11px] text-arena-text-faint">Saldo</p>
          <p className="text-base font-extrabold">
            {formatUfcPoints(wallet?.totalBalance ?? profile.initialBalance)}
          </p>
        </div>
        <div className="rounded-lg bg-arena-bg/60 py-2">
          <p className="text-[11px] text-arena-text-faint">Disponível</p>
          <p className="text-sm font-semibold">
            {formatUfcPoints(wallet?.availableBalance ?? profile.initialBalance)}
          </p>
        </div>
        <div className="rounded-lg bg-arena-bg/60 py-2">
          <p className="text-[11px] text-arena-text-faint">Pendente</p>
          <p className="text-sm font-semibold">{formatUfcPoints(wallet?.pendingPoints ?? 0)}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg bg-arena-bg/60 px-3 py-2">
        <span className="text-xs text-arena-text-faint">Lucro/prejuízo</span>
        <Badge tone={profitTone}>{formatUfcPoints(profit, { showSign: true })}</Badge>
      </div>

      {statsHref && (
        <Link
          to={statsHref}
          className="mt-3 block rounded-lg py-1.5 text-center text-xs font-medium text-arena-red hover:underline"
        >
          Ver estatísticas completas
        </Link>
      )}
    </div>
  )
}
