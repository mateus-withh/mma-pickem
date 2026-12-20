import { useState } from 'react'
import { Coins, X } from 'lucide-react'
import type { Fight } from '@/types/fight'
import type { Bet, BetSelection } from '@/types/bet'
import type { Profile } from '@/types/profile'
import type { WalletSummary } from '@/types/wallet'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { BetDialog } from './BetDialog'
import { FighterAvatar } from '@/components/features/fights/FighterAvatar'
import { formatUfcPoints } from '@/utils/currency'
import { formatAmericanOdd } from '@/utils/odds'
import { BET_STATUS_LABELS, BET_STATUS_TONES } from '@/utils/mmaConstants'

interface FightBettingPanelProps {
  fight: Fight
  profiles: Profile[]
  wallets: Record<string, WalletSummary>
  betsForFight: Bet[]
  /** Perfil vinculado ao login atual. Só nele é possível apostar ou cancelar apostas. */
  myProfileId: string | null
  /** Quando true (já existe resultado registrado), não permite apostas novas. */
  isFinished?: boolean
  onPlaceBet: (profileId: string, selection: BetSelection, stake: number) => Promise<void>
  onCancelBet: (betId: string) => Promise<void>
}

/** O que de fato mudou no saldo do jogador com essa aposta, uma vez liquidada. */
function settledAmountLabel(bet: Bet): string | null {
  if (bet.status === 'WON') return `${formatUfcPoints(bet.potentialProfit, { showSign: true })} de lucro`
  if (bet.status === 'LOST') return `${formatUfcPoints(-bet.stake, { showSign: true })}`
  if (bet.status === 'VOID') return 'Valor devolvido'
  return null
}

export function FightBettingPanel({
  fight,
  profiles,
  wallets,
  betsForFight,
  myProfileId,
  isFinished = false,
  onPlaceBet,
  onCancelBet,
}: FightBettingPanelProps) {
  const [isBetting, setIsBetting] = useState(false)

  if (profiles.length === 0) return null

  const myProfile = profiles.find((profile) => profile.id === myProfileId)

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {!myProfileId && (
        <p className="text-xs text-arena-text-faint sm:col-span-2">
          Seu login ainda não está vinculado a um perfil, então você só consegue acompanhar as apostas. Peça
          ao administrador para vincular.
        </p>
      )}

      {profiles.map((profile) => {
        const isMine = profile.id === myProfileId
        const bet = betsForFight.find((b) => b.profileId === profile.id)
        const pickedA = bet?.selection === 'FIGHTER_A'
        const fighterName = pickedA ? fight.fighterAName : fight.fighterBName
        const fighterPhoto = pickedA ? fight.fighterAPhotoUrl : fight.fighterBPhotoUrl
        const settledLabel = bet ? settledAmountLabel(bet) : null

        return (
          <div key={profile.id} className="rounded-md border border-arena-border p-3">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-arena-text-muted">
              {profile.name}
              {isMine ? ' (você)' : ''}
            </p>

            {bet ? (
              <div className="flex items-center justify-between gap-2 text-sm">
                <FighterAvatar name={fighterName} photoUrl={fighterPhoto} size={40} />
                <div className="mr-auto">
                  <p className="font-medium">
                    {fighterName}{' '}
                    <span className="font-mono text-arena-gold">{formatAmericanOdd(bet.oddSnapshot)}</span>
                  </p>
                  <p className="text-xs text-arena-text-faint">
                    {formatUfcPoints(bet.stake)}
                    {settledLabel
                      ? ` · ${settledLabel}`
                      : ` · retorno pot. ${formatUfcPoints(bet.potentialPayout)}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={BET_STATUS_TONES[bet.status]}>{BET_STATUS_LABELS[bet.status]}</Badge>
                  {bet.status === 'PENDING' && isMine && (
                    <button
                      onClick={() => onCancelBet(bet.id)}
                      className="rounded p-1 text-arena-text-faint hover:bg-arena-red/10 hover:text-arena-red"
                      aria-label="Cancelar aposta"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            ) : isFinished ? (
              <p className="text-xs text-arena-text-faint">Luta finalizada — sem aposta.</p>
            ) : isMine ? (
              <Button variant="secondary" onClick={() => setIsBetting(true)}>
                <Coins size={14} /> Apostar
              </Button>
            ) : (
              <p className="text-xs text-arena-text-faint">Ainda sem aposta.</p>
            )}
          </div>
        )
      })}

      {isBetting && myProfile && (
        <BetDialog
          fight={fight}
          profile={myProfile}
          availableBalance={wallets[myProfile.id]?.availableBalance ?? 0}
          onClose={() => setIsBetting(false)}
          onConfirm={({ selection, stake }) => onPlaceBet(myProfile.id, selection, stake)}
        />
      )}
    </div>
  )
}
