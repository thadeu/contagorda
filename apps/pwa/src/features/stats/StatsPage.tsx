import { useLayoutEffect, useState } from 'react'
import { useNavigate, useNavigationType } from 'react-router'
import { NavBar, NavButton } from '@/ui/NavBar'
import { DockedSheet } from '@/ui/DockedSheet'
import { Money } from '@/ui/Money'
import { EmptyState } from '@/ui/EmptyState'
import { Spinner } from '@/ui/Spinner'
import { ChevronLeftIcon, ChevronRightIcon, TargetIcon } from '@/ui/icons'
import { useMonth } from '@/app/useMonth'
import { useDocumentCanvas } from '@/ui/useDocumentCanvas'
import { monthKey, shiftMonth, todayIso } from '@/lib/dates'
import { useCategories } from '@/features/accounts/hooks'
import {
  useDeleteTransaction,
  useMonthlyTotals,
  useTogglePaid,
  useTransactions,
} from '@/features/transactions/hooks'
import { groupByDay } from '@/features/transactions/groupByDay'
import { DayGroupSection } from '@/features/transactions/components/DayGroupSection'
import { TransactionSheet } from '@/features/transactions/components/TransactionSheet'
import { MonthBars } from './components/MonthBars'
import { MonthPicker } from '@/features/dashboard/components/MonthPicker'
import { MonthDifference } from './components/MonthDifference'
import { difference, read } from './trend'
import { ALL, CategoryFilter, UNCATEGORISED } from './components/CategoryFilter'
import type { Transaction } from '@/services/types'
import { useIsDesktop } from '@/app/useIsDesktop'

/**
 * The history behind the month.
 *
 * The dashboard answers for one month; this answers what that month looks like
 * beside every other one. Same data, different question, so it is a screen
 * rather than a card that grew.
 *
 * The month lives in the URL, like everywhere else in the app, so a reload lands
 * on the month that was being read and a link to a month is a link to a month.
 * Local state would have been simpler and buys nothing: it loses both.
 *
 * Arriving resets it to the current month; going back clears it from the query
 * altogether — carrying it out is how browsing a chart ended up changing the
 * month on a screen nobody was looking at. Between those two the screen owns it — scrolling the chart writes
 * a month that only this screen is reading, and it is gone by the time anything
 * else could read it.
 *
 * Choosing a category narrows everything at once — the chart, the figure and
 * the list — because they are three views of one answer and a filter that moved
 * only the list would leave the other two contradicting it.
 *
 * The chips are built from the unfiltered month, so choosing one never removes
 * the way back to the others.
 *
 * Nothing on this screen gives way to a finger except the two things that
 * should: the chart pans sideways, the sheet moves up and down. Everywhere else
 * declares `touch-action: none`, which is what stops the whole page rubber-
 * banding under a drag that landed on a heading — the page has nowhere to go, so
 * the only thing that motion can express is that the app is not a native one.
 *
 * Declared per block rather than once at the root, because `touch-action`
 * intersects down the tree: `none` on the page would reach the sheet's list and
 * silently take its scrolling with it. The spacer at the bottom of the column
 * exists for the same reason — it covers the strip of page the chart does not
 * reach, and a rule that cannot be hung on an ancestor has to be hung on
 * something.
 *
 * The page does not scroll, and the sheet rests on top of it already open. It is
 * one screen with a panel on it rather than two blocks sharing the height —
 * splitting it read as two screens stacked, and left the chart without the room
 * to be a chart.
 */
export function StatsPage() {
  const navigate = useNavigate()
  const { month, setMonth } = useMonth()
  const arrival = useNavigationType()

  /**
   * Opening the screen asks where you are; reloading it asks where you were.
   *
   * A push is somebody navigating here, and the month they browsed to last time
   * is not an answer to that — so it resets. A pop is the first load of the
   * document, a refresh, or a step back through history, and every one of those
   * is a request for what the URL already says. Resetting on all of them would
   * throw away the reload the URL is there to survive.
   *
   * Before paint, not after. An effect that ran afterwards would draw one frame
   * at the old month and let the chart centre it before sliding away, which
   * reads as the screen changing its mind in front of you.
   */
  useLayoutEffect(() => {
    if (arrival !== 'PUSH') return

    setMonth(monthKey(todayIso()))
    // Once, on the way in. Anything after this is the person's own doing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const transactions = useTransactions(month)
  const categories = useCategories()
  const togglePaid = useTogglePaid(month)
  const remove = useDeleteTransaction()

  const [expanded, setExpanded] = useState(false)
  const [category, setCategory] = useState<string | null>(ALL)

  const totals = useMonthlyTotals(category)
  const [open, setOpen] = useState<Transaction | null>(null)

  const desktop = useIsDesktop()

  useDocumentCanvas('deep')

  const expenses = (transactions.data ?? []).filter((row) => row.kind === 'expense')
  const shown =
    category === ALL
      ? expenses
      : expenses.filter((row) => (row.category_id ?? UNCATEGORISED) === category)

  const totalCents = shown.reduce((total, row) => total + row.amount_cents, 0)
  const groups = groupByDay(shown, 'desc')
  const categoryMap = new Map((categories.data ?? []).map((c) => [c.id, c]))
  /**
   * Both arrows stay on screen and grey out at the ends. A control that vanishes
   * moves everything beside it and leaves nothing to explain why — greyed out
   * says "this is the edge", which is the answer someone is looking for.
   */
  const bars = totals.data ?? []
  /**
   * Anything on screen that is not the month it claims to be. The two queries
   * are asked separately and land separately, and a spinner that came back for
   * the second one after leaving for the first would read as a stutter.
   */
  const busy = transactions.isFetching || totals.isFetching
  const gap = difference(read(bars, monthKey(todayIso())), month)
  const oldest = bars[0]?.month ?? month
  const newest = bars[bars.length - 1]?.month ?? monthKey(todayIso())

  const paidCents = shown.filter((row) => row.paid_at !== null).reduce((total, row) => total + row.amount_cents, 0)
  const isCurrent = month === monthKey(todayIso())

  const heading = (
    <div className="flex items-center gap-2 px-3.5 pb-3">
      <MonthPicker month={month} onChange={setMonth} tone="pill" />

      <div className="ml-auto flex shrink-0 gap-1.5">
        <NavButton
          solid
          icon={ChevronLeftIcon}
          label="Mês anterior"
          disabled={month <= oldest}
          onClick={() => setMonth(shiftMonth(month, -1))}
        />

        {/* Between the two steps, because it is the third way to move along
            the same line — and the only one that does not depend on where
            you already are. Six months out, going back costs six taps or a
            scroll through the chart to find the month you started on. */}
        <NavButton
          solid
          icon={TargetIcon}
          label="Ir para o mês atual"
          disabled={isCurrent}
          onClick={() => setMonth(monthKey(todayIso()))}
        />

        <NavButton
          solid
          icon={ChevronRightIcon}
          label="Próximo mês"
          disabled={month >= newest}
          onClick={() => setMonth(shiftMonth(month, 1))}
        />
      </div>
    </div>
  )

  /*
   * The figure under the chart, as a statement reads under its graph: what the
   * month cost, then how much of it has gone and how much is still to go.
   *
   * It keeps the month it had until the new one arrives, and the spinner is
   * what stops that from being a lie. A blank here, or a zero, would both be
   * worse: R$ 0,00 is a real answer — a month with nothing spent — and the app
   * would be stating it with a straight face on the way to something else.
   */
  const summary = (
    <div className="touch-none px-4 pb-4">
      <p className="text-[0.9375rem] font-semibold text-accent-ink">
        {isCurrent ? 'Gasto até agora' : 'Gasto no mês'}
      </p>

      <p className="flex items-center gap-2.5 pt-1 text-[2.5rem] leading-tight font-semibold tracking-[-0.03em] text-ink">
        {transactions.data ? <Money cents={totalCents} /> : <span className="opacity-0">—</span>}

        {busy && <Spinner />}
      </p>

      {transactions.data && totalCents > 0 && (
        <p className="tnum flex flex-wrap gap-x-4 gap-y-1 pt-1.5 text-sm text-muted">
          <span>
            <span className="font-semibold text-ink">Pago</span> · <Money cents={paidCents} tone="muted" />
          </span>
          <span>
            <span className="font-semibold text-ink">A pagar</span> ·{' '}
            <Money cents={totalCents - paidCents} tone="muted" />
          </span>
        </p>
      )}

      {gap && (
        <div className="-mx-4 pt-3">
          <MonthDifference gap={gap} />
        </div>
      )}
    </div>
  )

  const chart = (
    <>
      {/* The one horizontal gesture on the screen, and the only place a finger
          moves anything other than the sheet. */}
      <div className="pb-4">
        <MonthBars totals={bars} selected={month} onSelect={setMonth} />
      </div>

      {summary}
    </>
  )

  const filter = (
    <CategoryFilter
      rows={expenses}
      categories={categoryMap}
      selected={category}
      onSelect={setCategory}
    />
  )

  const list = (
    <>
      {groups.length === 0 ? (
        <EmptyState title="Nada neste mês" hint="Escolha outro mês no gráfico." />
      ) : (
        groups.map((group) => (
          <DayGroupSection
            key={group.date}
            group={group}
            categories={categoryMap}
            onOpen={setOpen}
          />
        ))
      )}
    </>
  )

  const transactionSheet = (
    <>
      {open && (
        <TransactionSheet
          transaction={open}
          onClose={() => setOpen(null)}
          onTogglePaid={(t) => togglePaid.mutate({ id: t.id, paid: t.paid_at === null })}
          onDelete={(t, scope) => remove.mutate({ id: t.id, scope })}
        />
      )}
    </>
  )

  if (desktop) {
    return (
      <div className="px-8 pt-7 pb-16">
        <div className="-mx-3.5">
          {heading}
          {chart}
        </div>

        <section className="mt-2 overflow-hidden rounded-card border border-line bg-surface">
          <div className="border-b border-line px-2 py-3">{filter}</div>

          <div className="px-4 pb-4">{list}</div>
        </section>

        {transactionSheet}
      </div>
    )
  }

  return (
    <div className="relative h-full overflow-hidden overscroll-none bg-deep">
      <div className="flex h-full flex-col">
        <div className="touch-none">
          <NavBar
            topInset
            title="Despesas"
            leading={
              <NavButton
                solid
                icon={ChevronLeftIcon}
                label="Voltar"
                onClick={() => navigate({ pathname: '/', search: '' })}
              />
            }
          />

          {heading}
        </div>

        {chart}

        <div aria-hidden="true" className="flex-1 touch-none" />
      </div>

      <DockedSheet expanded={expanded} onExpandedChange={setExpanded} toolbar={filter}>
        {list}
      </DockedSheet>

      {transactionSheet}
    </div>
  )
}
