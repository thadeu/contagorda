import { useEffect, useState } from 'react'
import { useDeleteTransaction, useTransactions, useTogglePaid } from './hooks'
import { useCategories } from '@/features/accounts/hooks'
import { useActiveLedger } from '@/app/ledger/activeLedgerContext'
import { useMembers } from '@/features/ledgers/hooks'
import { usePanelHost } from '@/app/layout/panelHost'
import { groupByDay } from './groupByDay'
import { groupsByDay, sortRows } from './sorting'
import {
  LIST_ORDER,
  matchesFilters,
  matchesView,
  useFilterOpen,
  useStatusFilter,
} from './useStatusFilter'
import { peopleOf } from './people'
import { ActiveFilters } from './components/ActiveFilters'
import { DayGroupSection } from './components/DayGroupSection'
import { FilterSheet } from './components/FilterSheet'
import { StatusToggle } from './components/StatusToggle'
import { ScopeChip } from './components/ScopeChip'
import { TransactionRow } from './components/TransactionRow'
import { TransactionSheet } from './components/TransactionSheet'
import { EmptyState } from '@/ui/EmptyState'
import { NavButton } from '@/ui/NavBar'
import { FilterIcon } from '@/ui/icons'
import { Button } from '@/ui/Button'
import { UndoBar } from '@/ui/UndoBar'
import { useTransactionEditor } from './transactionEditorContext'
import type { Transaction } from '@/services/types'
import { fold } from '@/lib/text'

interface MonthListProps {
  month: string
  /** What the search bar holds. While it holds anything, status and scope step aside. */
  search?: string
  /**
   * How many rows are actually on screen, after every filter. The search bar
   * reads it to know whether there is a list to get out of the way of — and
   * "A pagar" with one row left is a short list however long the month is.
   */
  onVisibleCount?: (count: number) => void
  /**
   * The desktop's list: one panel holding the header and every day, flat.
   * Without it each day is a card of its own on the page, as on the phone.
   */
  framed?: boolean
}

/**
 * Filtering happens here rather than in the query so both tabs read one cached
 * month: switching between them is instant and costs no request, which matters
 * when that flick is the main interaction.
 *
 * The header is one row: what the month amounts to, then the two things you can
 * do to the list. The count and the controls used to be two blocks stacked, and
 * the segmented control held a permanent strip to answer a question asked once a
 * session — which left nowhere to put sorting without taking another.
 *
 * A search reads across the whole month, paid or not, income or expense: the
 * question being asked is "where is that row", and a tab that hides the answer
 * turns a search into a guess about which tab to be on first.
 */
export function MonthList({ month, search = '', onVisibleCount, framed = false }: MonthListProps) {
  const { status, scope, sort, recurring, by, setStatus, setScope, setView } = useStatusFilter()
  const transactions = useTransactions(month)
  const categories = useCategories()
  const { ledgerId } = useActiveLedger()
  const members = useMembers(ledgerId)
  const togglePaid = useTogglePaid(month)
  const remove = useDeleteTransaction()

  const [sheet, setSheet] = useState<Transaction | null>(null)
  const [undo, setUndo] = useState<Transaction | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  /*
   * On the desktop the filter panel lives in the address, so it stays open
   * through choosing, opening a row and coming back, and through a reload. On the
   * phone it is a sheet that is closed when done, and nobody wants a link that
   * opens one. The panel host is what says which this is.
   */
  const desktop = usePanelHost() !== null
  const panel = useFilterOpen()
  const filtering = desktop ? panel.open : sheetOpen
  const setFiltering = desktop ? panel.setOpen : setSheetOpen

  const editor = useTransactionEditor()
  const all = transactions.data ?? []
  const paid = all.filter((t) => t.paid_at !== null)
  const term = fold(search).trim()
  const searching = term !== ''
  const narrowed = searching
    ? all.filter((t) => fold(t.description).includes(term))
    : all.filter((t) => matchesView(t, scope, status))
  const visible = narrowed.filter((t) => matchesFilters(t, { recurring, by }))
  const filtered = recurring || by !== null
  const scoped = scope === 'income'

  const people = peopleOf(all, members.data ?? [], by)
  const person = by === null ? null : (people.find((p) => p.id === by)?.name ?? 'Pessoa')
  const recurringCount = all.filter((t) => t.recurring_series_id !== null).length

  const categoryMap = new Map((categories.data ?? []).map((c) => [c.id, c]))

  /*
   * Names under the rows only when the ledger is shared: on a space of one,
   * every row would carry the same name and say nothing.
   */
  const memberList = members.data ?? []
  const authors = new Map(memberList.length > 1 ? memberList.map((m) => [m.id, m.name.split(' ')[0]]) : [])
  const byDay = groupsByDay(sort)
  const groups = byDay ? groupByDay(visible, LIST_ORDER) : []
  const flat = byDay ? [] : sortRows(visible, sort, categoryMap)
  const empty = visible.length === 0
  const count = visible.length

  useEffect(() => {
    onVisibleCount?.(count)
  }, [count, onVisibleCount])

  function handleToggle(transaction: Transaction) {
    const nextPaid = transaction.paid_at === null

    togglePaid.mutate({ id: transaction.id, paid: nextPaid })

    // Only the disappearing direction needs recovery. Putting a row back into
    // the list being read is its own confirmation.
    setUndo(nextPaid ? transaction : null)
  }

  return (
    <>
      <div className={`flex items-center gap-2 ${framed ? 'px-4 pt-3.5 pb-1' : 'px-4 pt-5 pb-0.5'}`}>
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.0625rem] font-semibold text-ink">Lançamentos</h2>
          <p className="truncate text-xs text-muted">
            {searching ? (
              <>
                <span className="font-semibold text-ink">{visible.length}</span>{' '}
                {visible.length === 1 ? 'resultado' : 'resultados'}
              </>
            ) : scoped ? (
              <>
                <span className="font-semibold text-ink">{visible.length}</span>{' '}
                {visible.length === 1 ? 'receita' : 'receitas'}
              </>
            ) : (
              <>
                <span className="font-semibold text-ink">
                  {paid.length} de {all.length}
                </span>{' '}
                {all.length === 1 ? 'pago' : 'pagos'}
              </>
            )}
          </p>
        </div>

        {scoped ? (
          <ScopeChip label="Receitas" onClear={() => setScope('all')} />
        ) : (
          <StatusToggle status={status} onChange={setStatus} />
        )}
        <NavButton icon={FilterIcon} label="Filtrar e ordenar" onClick={() => setFiltering(true)} />
      </div>

      <ActiveFilters
        recurring={recurring}
        person={person}
        onClearRecurring={() => setView({ sort, recurring: false, by })}
        onClearPerson={() => setView({ sort, recurring, by: null })}
      />

      <div>
        {/* Everything that is not the list keeps the page's margins. Only the
            card of rows is allowed to reach the edges, because it is the only
            one that becomes the screen. */}
        <div className="px-4">
          {transactions.isPending && (
            <p className="px-1 py-10 text-sm text-muted">Carregando…</p>
          )}

          {transactions.isError && (
            <EmptyState
              title="Não deu para carregar o mês"
              hint="Verifique a conexão e tente de novo."
              action={<Button onClick={() => transactions.refetch()}>Tentar de novo</Button>}
            />
          )}

          {transactions.isSuccess && empty && filtered && (
            <EmptyState
              title="Nenhum lançamento com esses filtros"
              hint="Tire um filtro para ver mais do mês."
              action={
                <Button onClick={() => setView({ sort, recurring: false, by: null })}>
                  Limpar filtros
                </Button>
              }
            />
          )}

          {transactions.isSuccess && empty && !filtered && searching && (
            <EmptyState
              title={`Nada com “${search.trim()}” neste mês`}
              hint="A busca olha o nome de todo lançamento do mês, pago ou não."
            />
          )}

          {transactions.isSuccess && empty && !filtered && !searching && scoped && (
            <EmptyState
              title="Nenhuma receita neste mês"
              hint="O que entrar aparece aqui, recebido ou não."
              action={<Button onClick={editor.openNew}>Adicionar lançamento</Button>}
            />
          )}

          {transactions.isSuccess && empty && !filtered && !searching && !scoped && status === 'pending' && (
            <EmptyState
              title="Nada pendente neste mês"
              hint="Tudo que estava marcado já foi pago. Novas contas aparecem aqui."
              action={<Button onClick={editor.openNew}>Adicionar lançamento</Button>}
            />
          )}

          {transactions.isSuccess && empty && !filtered && !searching && !scoped && status === 'paid' && (
            <EmptyState
              title="Nada pago neste mês"
              hint="O que você marcar como pago aparece aqui."
            />
          )}
        </div>

        {!empty && (
          <div className={framed ? 'px-4 pb-2' : 'px-4 pb-4'}>
            {byDay ? (
              groups.map((group) => (
                <DayGroupSection
                  key={group.date}
                  group={group}
                  categories={categoryMap}
                  authors={authors}
                  onOpen={setSheet}
                  boxed={!framed}
                />
              ))
            ) : (
              <ul
                className={
                  framed ? 'pt-3' : 'mt-3.5 rounded-[1.375rem] border border-line bg-surface px-3.5 py-1'
                }
              >
                {flat.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    category={
                      transaction.category_id ? categoryMap.get(transaction.category_id) : undefined
                    }
                    author={transaction.created_by_id ? authors.get(transaction.created_by_id) : undefined}
                    onOpen={setSheet}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {filtering && (
        <FilterSheet
          view={{ sort, recurring, by }}
          people={people}
          recurringCount={recurringCount}
          onApply={setView}
          onClose={() => setFiltering(false)}
        />
      )}

      {sheet && (
        <TransactionSheet
          transaction={sheet}
          onClose={() => setSheet(null)}
          onTogglePaid={handleToggle}
          onDelete={(transaction, scope) => remove.mutate({ id: transaction.id, scope })}
        />
      )}

      {undo && (
        <UndoBar
          message={`${undo.description} · pago`}
          onUndo={() => {
            togglePaid.mutate({ id: undo.id, paid: false })
            setUndo(null)
          }}
          onDismiss={() => setUndo(null)}
        />
      )}
    </>
  )
}
