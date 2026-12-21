import { Avatar } from '@/ui/Avatar'
import { SearchIcon, WalletIcon } from '@/ui/icons'
import { useActiveLedger } from '@/app/ledger/activeLedgerContext'
import { spaceKind, spaceName } from '../space'

interface IdentityRowProps {
  name: string
  avatarUrl: string | null
  onOpenProfile: () => void
  /** Only where accounts is not already in the tab bar. */
  onOpenAccounts?: () => void
  /** Only where search is not already in the tab bar. */
  onOpenSearch?: () => void
}

/**
 * Which space you are working in, and the ways out of this screen.
 *
 * It replaces the greeting. "Boa noite, Thadeu" is warm and says nothing on the
 * second visit; the reference spends that space on the identity itself, which is
 * also the control that opens the profile — so the same pixels greet you and do
 * something.
 *
 * It used to name the person, and on a shared space that was the wrong answer to
 * the question people actually ask here. Somebody reading it on their own phone,
 * in a space their partner owns, saw their own name at the top and read it as
 * "this is my space" — while every entry they typed was landing in the shared
 * one. The name of the person signed in is never in doubt; the space is, and it
 * is the one that decides where the money goes.
 *
 * So the row names the space and says which kind it is. The avatar stays: this
 * is still the way into the profile, and a face is what people reach for.
 *
 * The greeting is back, small, above the space: it is warm on the first
 * visit and costs one line, while the space keeps the weight because it
 * decides where the money goes.
 *
 * Search and accounts live in the tab bar on the month view, as the platform
 * now puts them; the buttons here are for a screen without one.

 */
export function IdentityRow({
  name,
  avatarUrl,
  onOpenProfile,
  onOpenAccounts,
  onOpenSearch,
}: IdentityRowProps) {
  const { current } = useActiveLedger()

  return (
    <header className="flex items-center gap-3 px-4 pt-[max(0.5rem,calc(env(safe-area-inset-top)-var(--header-lift)))] pb-1">
      <button
        type="button"
        onClick={onOpenProfile}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Avatar name={name} url={avatarUrl} />

        <span className="min-w-0">
          <span className="block truncate text-xs text-muted">Olá, {name || 'você'}</span>

          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
              {spaceName(current) || name || 'Você'}
            </span>
            <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-medium text-accent-ink">
              {spaceKind(current)}
            </span>
          </span>
        </span>
      </button>

      {onOpenSearch && (
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Buscar lançamentos"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink"
        >
          <SearchIcon className="size-5" />
        </button>
      )}

      {onOpenAccounts && (
        <button
          type="button"
          onClick={onOpenAccounts}
          aria-label="Contas"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink"
        >
          <WalletIcon className="size-5" />
        </button>
      )}
    </header>
  )
}
