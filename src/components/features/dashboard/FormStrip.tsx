import clsx from 'clsx'
import type { Bet } from '@/types/bet'
import { computeBettorStats } from '@/utils/betStats'

interface FormStripProps {
  bets: Bet[]
  profileId: string
}

function shortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }).replace('/', '.')
}

/** Últimas apostas decididas do perfil, em quadradinhos V/D, com uma frase resumindo. */
export function FormStrip({ bets, profileId }: FormStripProps) {
  const stats = computeBettorStats(bets, profileId)

  return (
    <div>
      <div className="border-t border-arena-border pt-3 font-mono text-xs uppercase tracking-widest text-arena-text-muted">
        03 — Sua forma
      </div>

      {stats.settled === 0 ? (
        <p className="mt-4 text-base text-arena-text-muted">
          Nenhuma aposta decidida ainda. Depois do primeiro card, sua forma aparece aqui.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-x-9 gap-y-4">
          <div className="flex gap-1.5">
            {stats.recent.map((entry) => (
              <div key={entry.id} className="text-center font-mono text-[11px] text-arena-text-muted">
                <div
                  className={clsx(
                    'flex h-9 w-9 items-center justify-center text-base font-semibold',
                    entry.won ? 'bg-arena-text text-arena-bg' : 'bg-arena-red text-white',
                  )}
                >
                  {entry.won ? 'V' : 'D'}
                </div>
                <div className="mt-1">{shortDate(entry.date)}</div>
              </div>
            ))}
          </div>

          <p className="max-w-lg flex-1 basis-72 text-lg leading-snug">
            Você acerta {Math.round(stats.hitRate ?? 0)}% das apostas
            {stats.underdogBets > 0 && (
              <>
                , e {stats.underdogWins} de {stats.underdogBets}{' '}
                {stats.underdogBets === 1 ? 'azarão' : 'azarões'}.{' '}
                <span className="text-[#ff6a4d]">A zebra é o que separa vocês.</span>
              </>
            )}
            {stats.underdogBets === 0 && '.'}
          </p>
        </div>
      )}
    </div>
  )
}
