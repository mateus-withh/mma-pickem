import clsx from 'clsx'
import { RATING_ATTRIBUTES } from '@/types/fighterRating'
import { TIER_BAR, TIER_TEXT, scoreTier, type FighterSheet } from '@/utils/fighterOverall'

/** "Carta" do lutador estilo FIFA: Overall grande e os 7 atributos de 20 a 99. */
export function FighterSheetCard({ sheet }: { sheet: FighterSheet }) {
  const overallTier = sheet.overall === null ? null : scoreTier(sheet.overall)

  return (
    <div className="rounded-2xl border border-arena-border bg-arena-surface p-5">
      <div className="flex items-center gap-5">
        <div className="shrink-0 text-center">
          <p
            className={clsx(
              'font-mono text-6xl font-black leading-none',
              overallTier ? TIER_TEXT[overallTier] : 'text-arena-text-faint',
            )}
          >
            {sheet.overall ?? '--'}
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-arena-text-faint">Overall</p>
        </div>
        <p className="text-sm text-arena-text-muted">
          {sheet.ratingCount === 0
            ? 'Ainda sem avaliações. Depois de cada luta, vocês dois podem dar de 1 a 5 estrelas em cada atributo.'
            : `Média de ${sheet.ratingCount} ${sheet.ratingCount === 1 ? 'avaliação' : 'avaliações'} em ${sheet.fightsRated} ${sheet.fightsRated === 1 ? 'luta' : 'lutas'}.`}
        </p>
      </div>

      <div className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {RATING_ATTRIBUTES.map(({ key, label, short }) => {
          const score = sheet.scores[key]
          const tier = score === null ? null : scoreTier(score)
          return (
            <div key={key}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-arena-text-muted">
                  <span className="mr-2 font-mono text-[11px] text-arena-text-faint">{short}</span>
                  {label}
                </span>
                <span
                  className={clsx('font-mono font-bold', tier ? TIER_TEXT[tier] : 'text-arena-text-faint')}
                >
                  {score ?? '--'}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-arena-bg">
                <div
                  className={clsx('h-full rounded-full', tier ? TIER_BAR[tier] : 'bg-transparent')}
                  style={{ width: `${score ?? 0}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
