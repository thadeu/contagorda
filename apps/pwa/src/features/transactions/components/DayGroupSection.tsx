import type { Category, Transaction } from '@/services/types'
import type { DayGroup } from '@/features/transactions/groupByDay'
import { dayHeading, isToday } from '@/lib/dates'
import { Money } from '@/ui/Money'
import { TransactionRow } from './TransactionRow'

interface DayGroupSectionProps {
  group: DayGroup
  categories: Map<string, Category>
  onOpen: (transaction: Transaction) => void
  /** Who entered each row, by member id, for the line under its name. */
  authors?: Map<string, string>
  /**
   * Each day on a card of its own, with its heading above the card — the
   * month view on the phone. Without it the day sits flat on whatever surface
   * holds it, as in the statistics sheet and the desktop's list panel.
   */
  boxed?: boolean
}

export function DayGroupSection({ group, categories, onOpen, authors, boxed = false }: DayGroupSectionProps) {
  const today = isToday(group.date)

  const rows = group.transactions.map((transaction) => (
    <TransactionRow
      key={transaction.id}
      transaction={transaction}
      category={transaction.category_id ? categories.get(transaction.category_id) : undefined}
      author={transaction.created_by_id ? authors?.get(transaction.created_by_id) : undefined}
      onOpen={onOpen}
    />
  ))

  return (
    <section className={boxed ? 'pt-3.5' : 'pt-4'}>
      <header className={`flex items-baseline justify-between ${boxed ? 'px-1 pb-1.5' : 'pb-2'}`}>
        <h3 className={`text-[0.8125rem] font-semibold ${today ? 'text-accent-ink' : 'text-ink'}`}>
          {dayHeading(group.date)}
        </h3>
        <Money cents={Math.abs(group.netCents)} tone="muted" className="text-xs" />
      </header>

      {boxed ? (
        <ul className="rounded-[1.375rem] border border-line bg-surface px-3.5 py-1">{rows}</ul>
      ) : (
        <ul>{rows}</ul>
      )}
    </section>
  )
}
