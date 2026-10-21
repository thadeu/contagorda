import { Money } from '@/ui/Money'
import { parts, todayIso } from '@/lib/dates'
import { useTransactions } from '@/features/transactions/hooks'
import { SLICE_COLORS, useCategoryTotals } from '../useCategoryTotals'

const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** The desktop column beside the list: the month by category. */
export function CategoryCard({ month }: { month: string }) {
  const { slices } = useCategoryTotals(month)

  return (
    <section className="flex flex-col gap-3.5 rounded-card border border-line bg-surface p-[1.375rem]">
      <h2 className="text-[1.0625rem] font-semibold text-ink">Por categoria</h2>

      {slices.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma despesa neste mês.</p>
      ) : (
        <>
          <div className="flex h-2.5 gap-1" aria-hidden="true">
            {slices.map((slice, index) => (
              <span
                key={slice.key}
                style={{ flexGrow: slice.share }}
                className={`rounded-full ${SLICE_COLORS[index] ?? 'bg-sunken'}`}
              />
            ))}
          </div>

          <ul className="flex flex-col gap-3">
            {slices.map((slice, index) => (
              <li key={slice.key} className="flex items-center gap-2.5 text-sm text-ink">
                <span
                  className={`size-2.5 shrink-0 rounded-[0.25rem] ${SLICE_COLORS[index] ?? 'bg-sunken'}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{slice.name}</span>
                <span className="tnum text-[0.8125rem] text-muted">{Math.round(slice.share * 100)}%</span>
                <Money cents={slice.cents} className="w-28 shrink-0 text-right font-semibold" />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/**
 * What falls due next: the unpaid expenses from today on, soonest first.
 * Overdue rows are the list's to shout about; this is what is coming.
 */
export function UpcomingCard({ month }: { month: string }) {
  const transactions = useTransactions(month)
  const today = todayIso()

  const upcoming = (transactions.data ?? [])
    .filter((t) => t.kind === 'expense' && t.paid_at === null && t.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)

  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-[1.375rem]">
      <h2 className="text-[1.0625rem] font-semibold text-ink">Próximos vencimentos</h2>

      {upcoming.length === 0 ? (
        <p className="text-sm text-muted">Nada a vencer no resto do mês.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((row) => {
            const { month: m, day } = parts(row.date)

            return (
              <li key={row.id} className="flex items-center gap-3">
                <span className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-sunken py-1.5">
                  <span className="tnum text-base leading-tight font-semibold text-ink">{day}</span>
                  <span className="text-[0.625rem] tracking-[0.06em] text-muted uppercase">
                    {MONTHS_SHORT[m - 1]}
                  </span>
                </span>

                <span className="min-w-0 flex-1 truncate text-sm text-ink">{row.description}</span>
                <Money cents={row.amount_cents} className="shrink-0 text-sm font-semibold" />
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
