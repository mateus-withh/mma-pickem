import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, User } from 'lucide-react'
import { useProfileStore } from '@/store/profileStore'
import { useBetStore } from '@/store/betStore'
import { formatUfcPoints, formatPercent, formatPlainPercent } from '@/utils/currency'
import { formatAmericanOdd } from '@/utils/odds'
import { computeProfileStatistics } from '@/utils/statistics'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ComingSoon } from '@/components/ui/ComingSoon'

interface StatBoxProps {
  label: string
  value: string
  tone?: 'green' | 'red'
}

function StatBox({ label, value, tone }: StatBoxProps) {
  return (
    <div className="border-t border-arena-border pt-3">
      <p className="font-mono text-[11px] uppercase tracking-widest text-arena-text-muted">{label}</p>
      <p
        className={`mt-1 font-condensed text-4xl font-extrabold leading-none ${
          tone === 'green' ? 'text-arena-green' : tone === 'red' ? 'text-[#ff6a4d]' : 'text-arena-text'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

export function ProfilePage() {
  const { profileId } = useParams<{ profileId: string }>()

  const profiles = useProfileStore((state) => state.profiles)
  const wallets = useProfileStore((state) => state.wallets)

  const bets = useBetStore((state) => state.bets)
  const loadBets = useBetStore((state) => state.loadBets)

  useEffect(() => {
    loadBets()
  }, [loadBets])

  const profile = profiles.find((p) => p.id === profileId)

  if (!profile) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
        >
          <ArrowLeft size={15} /> Voltar ao Início
        </Link>
        <ComingSoon
          icon={User}
          title="Perfil não encontrado"
          description="Esse perfil pode ter sido removido."
          phase="Perfis"
        />
      </div>
    )
  }

  const wallet = wallets[profile.id]
  const stats = wallet ? computeProfileStatistics(profile.id, bets, wallet) : null

  return (
    <div className="space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-arena-text-muted hover:text-arena-text"
      >
        <ArrowLeft size={15} /> Voltar ao Início
      </Link>

      <PageHeader kicker={profile.active ? 'Perfil ativo' : 'Perfil inativo'} title={profile.name} />

      {wallet && (
        <section className="space-y-4">
          <SectionLabel>Carteira</SectionLabel>
          <div className="grid grid-cols-3 gap-x-6 gap-y-5">
            <StatBox label="Saldo" value={formatUfcPoints(wallet.totalBalance)} />
            <StatBox label="Disponível" value={formatUfcPoints(wallet.availableBalance)} />
            <StatBox label="Pendente" value={formatUfcPoints(wallet.pendingPoints)} />
          </div>
        </section>
      )}

      {stats && (
        <section className="space-y-4">
          <SectionLabel>Estatísticas</SectionLabel>
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <StatBox label="Total de apostas" value={String(stats.totalBets)} />
            <StatBox label="Vitórias" value={String(stats.wins)} tone="green" />
            <StatBox label="Derrotas" value={String(stats.losses)} tone="red" />
            <StatBox label="Apostas anuladas" value={String(stats.voided)} />
            <StatBox label="Taxa de acerto" value={formatPlainPercent(stats.winRate)} />
            <StatBox label="ROI" value={formatPercent(stats.roi)} />
            <StatBox label="Total apostado" value={formatUfcPoints(stats.totalWagered)} />
            <StatBox label="Total retornado" value={formatUfcPoints(stats.totalReturned)} />
            <StatBox
              label="Lucro/Prejuízo"
              value={formatUfcPoints(stats.profit, { showSign: true })}
              tone={stats.profit > 0 ? 'green' : stats.profit < 0 ? 'red' : undefined}
            />
            <StatBox
              label="Maior odd vencida"
              value={stats.biggestWinningOdd !== null ? formatAmericanOdd(stats.biggestWinningOdd) : '—'}
            />
            <StatBox
              label="Maior lucro em uma aposta"
              value={
                stats.biggestSingleBetProfit !== null ? formatUfcPoints(stats.biggestSingleBetProfit) : '—'
              }
            />
            <StatBox label="Maior sequência de vitórias" value={String(stats.longestWinStreak)} />
            <StatBox label="Maior sequência de derrotas" value={String(stats.longestLossStreak)} />
          </div>
        </section>
      )}
    </div>
  )
}
