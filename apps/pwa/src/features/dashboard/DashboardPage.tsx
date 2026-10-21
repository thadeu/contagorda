import { useRef, useState } from 'react'
import { useMonth } from '@/app/useMonth'
import { useGreeting } from '@/app/useGreeting'
import { useRefreshMonth, useTransactions } from '@/features/transactions/hooks'
import { usePullToRefresh } from '@/ui/usePullToRefresh'
import { Spinner } from '@/ui/Spinner'
import { MonthList } from '@/features/transactions/MonthList'
import { MonthSummary } from './components/MonthStack'
import { MonthChips } from './components/MonthChips'
import { ProfileSheet } from './components/ProfileButton'
import { IdentityRow } from './components/IdentityRow'
import { SpendingCard } from './components/SpendingCard'
import { IncomeCard } from './components/IncomeCard'
import { CategoryCard, UpcomingCard } from './components/SideCards'
import { PhoneTabBar } from './components/PhoneTabBar'
import { spaceName } from './space'
import { useDocumentCanvas } from '@/ui/useDocumentCanvas'
import { useFadingCanvas } from '@/ui/useFadingCanvas'
import { useActiveLedger } from '@/app/ledger/activeLedgerContext'
import { AccountsSheet } from '@/features/accounts/AccountsSheet'
import { SearchDock } from '@/features/search/SearchDock'
import { useIsDesktop } from '@/app/useIsDesktop'
import { SEARCH_INPUT_ATTR } from '@/app/layout/useDesktopShortcuts'
import { Kbd } from '@/app/layout/Sidebar'
import { PlusIcon, SearchIcon } from '@/ui/icons'
import { useTransactionEditor } from '@/features/transactions/transactionEditorContext'
import { monthLabel } from '@/lib/dates'

export function DashboardPage() {
  const [profileOpen, setProfileOpen] = useState(false)
  const [accountsOpen, setAccountsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const { month, setMonth } = useMonth()
  const { firstName, avatarUrl, email } = useGreeting()
  const transactions = useTransactions(month)

  const content = useRef<HTMLDivElement>(null)
  const { refreshing } = usePullToRefresh(content, useRefreshMonth())

  const { current } = useActiveLedger()
  const desktop = useIsDesktop()
  const editor = useTransactionEditor()

  useDocumentCanvas('sky')
  useFadingCanvas()

  const rows = transactions.data ?? []
  const expenses = rows.filter((t) => t.kind === 'expense')
  const paid = expenses.filter((t) => t.paid_at !== null)
  const income = rows.filter((t) => t.kind === 'income')

  const summary = {
    month,
    remainingCents: sum(expenses) - sum(paid),
    paidCents: sum(paid),
    totalCents: sum(expenses),
    incomeCents: sum(income),
    paidCount: paid.length,
    count: expenses.length,
  }

  /* Focus inside the tap itself: iOS raises the keyboard only for a focus
     that happens in the same gesture, never one from an effect after render.
     The field is already mounted, just out of sight, so it can take it. */
  function openSearch() {
    setSearchOpen(true)
    searchInput.current?.focus({ preventScroll: true })
  }

  if (desktop) {
    return (
      <div ref={content} className="flex flex-col gap-5 px-8 pt-7 pb-12">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto min-w-48">
            <p className="text-[0.8125rem] text-muted">{spaceName(current) || firstName || 'Você'}</p>
            <h1 className="text-[1.75rem] font-semibold tracking-[-0.025em] text-ink first-letter:uppercase">
              {monthLabel(month)}
            </h1>
          </div>

          <MonthChips month={month} onChange={setMonth} span={[2, 2]} variant="segment" />

          <DesktopSearch value={search} onChange={setSearch} />

          <button
            type="button"
            onClick={editor.openNew}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-fill px-[1.125rem] text-sm font-semibold text-on-fill"
          >
            <PlusIcon className="size-[1.125rem]" strokeWidth={2.2} aria-hidden="true" />
            Novo lançamento
          </button>
        </header>

        <div className="flex flex-col gap-3 lg:flex-row">
          <MonthSummary wide className="lg:flex-[2]" {...summary} />

          <div className="lg:flex-1">
            <IncomeCard month={month} detailed />
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 lg:flex-row">
          <div className="w-full min-w-0 rounded-card border border-line bg-surface p-2 lg:flex-[2]">
            <MonthList month={month} search={search} framed />
          </div>

          <aside className="flex w-full min-w-0 flex-col gap-3 lg:flex-1">
            <CategoryCard month={month} />
            <UpcomingCard month={month} />
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div ref={content} className="relative flex min-h-full flex-col" aria-busy={refreshing}>
      <PullIndicator />

      <IdentityRow
        name={firstName}
        avatarUrl={avatarUrl}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {profileOpen && (
        <ProfileSheet
          name={firstName || 'Sua conta'}
          email={email}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {accountsOpen && <AccountsSheet onClose={() => setAccountsOpen(false)} />}

      <MonthChips month={month} onChange={setMonth} />

      <div className="px-4">
        <MonthSummary {...summary} />
      </div>

      <div className="grid grid-cols-2 gap-2 px-4 pt-2">
        <IncomeCard month={month} />
        <SpendingCard month={month} />
      </div>

      <MonthList month={month} search={search} />

      <PhoneTabBar
        hidden={searchOpen}
        onOpenAccounts={() => setAccountsOpen(true)}
        onOpenSearch={openSearch}
        onAdd={editor.openNew}
      />

      <SearchDock
        ref={searchInput}
        open={searchOpen}
        term={search}
        onTermChange={setSearch}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  )
}

/**
 * Sits above the top of the page, and is only ever seen because the page has
 * been pulled down past it.
 *
 * Its opacity is the pull itself — `--pull` runs from 0 to 1 over the distance
 * that has to be travelled before letting go means anything, so the spinner
 * arrives exactly as the gesture becomes one. Read from CSS rather than from
 * state, because the alternative is a re-render for every frame of a drag.
 */
function PullIndicator() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-9 flex justify-center opacity-[var(--pull,0)]"
    >
      <Spinner className="text-[2rem]" />
    </div>
  )
}

/**
 * The phone's search floats at the foot of the screen, where a thumb is. On the
 * desktop it sits in the page header beside the month it filters, and `/`
 * reaches it from anywhere.
 */
function DesktopSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex h-11 w-64 items-center gap-2 rounded-full border border-line bg-surface px-3.5 focus-within:border-muted">
      <SearchIcon className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden="true" />

      <input
        {...{ [SEARCH_INPUT_ATTR]: '' }}
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder="Buscar no mês"
        aria-label="Buscar lançamentos"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return

          onChange('')
          event.currentTarget.blur()
        }}
        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
      />

      {value === '' && <Kbd>/</Kbd>}
    </label>
  )
}

function sum(rows: { amount_cents: number }[]): number {
  return rows.reduce((total, row) => total + row.amount_cents, 0)
}
