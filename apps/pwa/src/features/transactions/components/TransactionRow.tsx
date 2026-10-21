import type { Category, Transaction } from '@/services/types'
import { Money } from '@/ui/Money'
import { RepeatIcon } from '@/ui/icons'
import { isFuture, isToday } from '@/lib/dates'

interface TransactionRowProps {
  transaction: Transaction
  category?: Category
  /** Who entered it, when the ledger has more than one person to tell apart. */
  author?: string
  onOpen: (transaction: Transaction) => void
}

/**
 * The row carries no horizontal padding of its own. Whatever holds it — the
 * day's card on the month view, the docked sheet on the statistics screen — is
 * already inset, and a row that pads itself again lands three indents from the
 * edge of the screen while the surface it sits on lands at one.
 *
 * The whole row is one target, and it opens a sheet rather than acting.
 *
 * Under the amount, the row says where it stands only when the tab has not
 * already said it: overdue, due today, or whether income has landed. Only
 * overdue is a coloured pill, because it is the one row that asks to be acted
 * on.
 */
export function TransactionRow({ transaction, category, author, onOpen }: TransactionRowProps) {
  const paid = transaction.paid_at !== null
  const overdue = !paid && !isFuture(transaction.date) && !isToday(transaction.date)
  const income = transaction.kind === 'income'

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(transaction)}
        className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-control bg-row px-3 py-2.5 text-left"
      >
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-[0.8rem] text-base ${
            income ? 'bg-in/12' : 'bg-accent-soft'
          }`}
          aria-hidden="true"
        >
          {category?.icon ?? '•'}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[0.9375rem] font-medium text-ink">{transaction.description}</span>

          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className="min-w-0 truncate">{category?.name ?? 'Sem categoria'}</span>

            {transaction.recurrence && hasPlace(transaction.recurrence) && (
              <span
                aria-label={`${transaction.recurrence.position} de ${transaction.recurrence.total}`}
                className="tnum inline-flex shrink-0 items-center gap-1 rounded-chip bg-sunken px-1.5 py-0.5 text-[0.6875rem] font-medium text-ink"
              >
                <RepeatIcon className="size-3 text-muted" aria-hidden="true" />
                {transaction.recurrence.position}/{transaction.recurrence.total}
              </span>
            )}

            {author && <span className="shrink-0 truncate">· {author}</span>}
          </span>
        </span>

        <span className="flex shrink-0 flex-col items-end gap-1">
          <Money
            cents={transaction.amount_cents}
            tone={income ? 'in' : paid ? 'muted' : 'default'}
            className="text-[0.9375rem] font-semibold"
          />

          <RowStatus paid={paid} income={income} overdue={overdue} today={isToday(transaction.date)} />
        </span>
      </button>
    </li>
  )
}

function RowStatus({
  paid,
  income,
  overdue,
  today,
}: {
  paid: boolean
  income: boolean
  overdue: boolean
  today: boolean
}) {
  if (overdue) {
    return (
      <span className="rounded-full bg-out/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-out">
        {income ? 'Não recebido' : 'Atrasado'}
      </span>
    )
  }

  if (today && !paid) return <span className="text-xs font-medium text-accent-ink">Vence hoje</span>

  /*
   * An expense says nothing more. The list is already split into "A pagar" and
   * "Pagos", so a word under every row would repeat the tab on each line.
   * Income is shown across both, under its own scope, so it still says which.
   */
  if (!income) return null

  return paid ? (
    <span className="text-xs font-medium text-in">Recebido</span>
  ) : (
    <span className="text-xs text-muted">A receber</span>
  )
}

/**
 * Whether the server said where the row stands.
 *
 * It always does, from the release that introduced it. A tag drawn from a
 * response that predates it would read "/", which is worse than no tag.
 */
function hasPlace(rule: NonNullable<Transaction['recurrence']>): boolean {
  return Number.isInteger(rule.position) && Number.isInteger(rule.total)
}
