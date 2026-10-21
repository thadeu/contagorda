import { Money } from '@/ui/Money'
import { formatBRL } from '@/lib/money'
import { useTransactions } from '@/features/transactions/hooks'
import { useStatusFilter } from '@/features/transactions/useStatusFilter'

/**
 * What comes in this month, and what is left once everything has gone out.
 *
 * It is also the switch that narrows the list to income: the card shows the
 * sum, and pressing it shows the rows behind the sum. The border takes the
 * income green while it is on, so the list below is never filtered without
 * the screen saying so.
 *
 * `detailed` is the desktop card, which has the height for the rows
 * themselves.
 */
export function IncomeCard({ month, detailed = false }: { month: string; detailed?: boolean }) {
  const transactions = useTransactions(month)
  const { scope, setScope } = useStatusFilter()
  const active = scope === 'income'

  const all = transactions.data ?? []
  const rows = all.filter((t) => t.kind === 'income')
  const totalCents = rows.reduce((total, row) => total + row.amount_cents, 0)
  const expenseCents = all
    .filter((t) => t.kind === 'expense')
    .reduce((total, row) => total + row.amount_cents, 0)
  const received = rows.filter((row) => row.paid_at !== null)

  const leftoverCents = totalCents - expenseCents

  return (
    <button
      type="button"
      onClick={() => setScope(active ? 'all' : 'income')}
      aria-pressed={active}
      aria-label={active ? 'Mostrar todos os lançamentos' : 'Mostrar só as receitas'}
      className={`flex h-full w-full flex-col border bg-surface text-left transition-colors ${
        active ? 'border-in' : 'border-line'
      } ${detailed ? 'gap-3.5 rounded-card p-[1.375rem]' : 'gap-1.5 rounded-[1.375rem] p-3.5'}`}
    >
      <span className={`flex items-center gap-1.5 text-muted ${detailed ? 'text-[0.8125rem]' : 'text-xs'}`}>
        <span className="size-2 rounded-full bg-in" aria-hidden="true" />
        Entradas
      </span>

      <Money
        cents={totalCents}
        className={`block font-semibold tracking-[-0.02em] ${detailed ? 'text-3xl' : 'text-[1.1875rem]'}`}
      />

      {detailed && rows.length > 0 && (
        <span className="mt-auto flex flex-col gap-2.5">
          {rows.slice(0, 3).map((row) => (
            <span key={row.id} className="flex justify-between gap-3 text-[0.8125rem] text-ink">
              <span className="truncate">{row.description}</span>
              <Money cents={row.amount_cents} className="shrink-0 font-semibold" />
            </span>
          ))}
        </span>
      )}

      <span className={`truncate text-xs font-medium ${
          totalCents === 0 ? 'text-muted' : leftoverCents >= 0 || detailed ? 'text-in' : 'text-out'
        }`}>
        {totalCents === 0
          ? 'Nenhuma entrada'
          : detailed
            ? received.length === rows.length
              ? 'Tudo recebido'
              : `${received.length} de ${rows.length} recebidas`
            : leftoverCents >= 0
              ? `Sobra ${formatBRL(leftoverCents)}`
              : `Faltam ${formatBRL(-leftoverCents)}`}
      </span>
    </button>
  )
}
