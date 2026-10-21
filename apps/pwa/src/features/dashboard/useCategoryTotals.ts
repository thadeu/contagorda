import { useCategories } from '@/features/accounts/hooks'
import { useTransactions } from '@/features/transactions/hooks'

export interface CategoryTotal {
  key: string
  name: string
  cents: number
  share: number
}

/**
 * The month's spending by category, largest first, with everything past the
 * first `top` folded into one "Outros" slice.
 *
 * A bar of twelve slivers says nothing; three named slices and the rest says
 * where the money went.
 */
export function useCategoryTotals(month: string, top = 3) {
  const transactions = useTransactions(month)
  const categories = useCategories()

  const names = new Map((categories.data ?? []).map((category) => [category.id, category.name]))
  const rows = (transactions.data ?? []).filter((t) => t.kind === 'expense')
  const totalCents = rows.reduce((total, row) => total + row.amount_cents, 0)

  if (totalCents === 0) return { totalCents, slices: [] as CategoryTotal[] }

  const byCategory = new Map<string, number>()

  for (const row of rows) {
    const key = row.category_id ?? 'none'

    byCategory.set(key, (byCategory.get(key) ?? 0) + row.amount_cents)
  }

  const sorted = [...byCategory.entries()].sort((a, b) => b[1] - a[1])
  const rest = sorted.slice(top).reduce((total, [, cents]) => total + cents, 0)

  const slices: CategoryTotal[] = sorted.slice(0, top).map(([key, cents]) => ({
    key,
    name: names.get(key) ?? 'Sem categoria',
    cents,
    share: cents / totalCents,
  }))

  if (rest > 0) slices.push({ key: 'rest', name: 'Outros', cents: rest, share: rest / totalCents })

  return { totalCents, slices }
}

/**
 * One colour per slice, in order: the accent walked down, then grey. Not the
 * ink: in the dark theme it is near-white, and the third slice became the
 * brightest thing on the card.
 */
export const SLICE_COLORS = ['bg-accent', 'bg-accent/55', 'bg-accent/25', 'bg-faint']
