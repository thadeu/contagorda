import { useEffect, useRef, useState, type RefObject } from 'react'
import { NavLink, useLocation } from 'react-router'
import type { AppIcon } from '@/ui/icons'
import { CalendarIcon, ChartIcon, PlusIcon, SearchIcon, WalletIcon } from '@/ui/icons'

interface PhoneTabBarProps {
  onOpenAccounts: () => void
  onOpenSearch: () => void
  onAdd: () => void
  /** Out of the way while the search bar holds the foot of the screen. */
  hidden?: boolean
}

/**
 * The phone's foot, after the platform's own: a capsule of frosted glass with
 * the places in it, search as one of them, and the main action as a glass
 * button of its own beside it.
 *
 * Scrolling down shrinks the capsule to the tab you are on, the way the system
 * bar minimises, so the list gets the width back while it is being read.
 * Scrolling up, or reaching the end, brings the rest back.
 *
 * Sticky rather than fixed. A fixed box is inset by the safe areas in the
 * installed app and comes up short of the screen; a sticky one is part of the
 * scroller's content, so it rides at the foot while there is more to read and
 * settles below the last row when there is not. The glass needs the list to
 * pass under it, and sticky is what lets it.
 *
 * Its foot is the platform's: the capsule sits inside the home indicator's
 * area rather than above it, about 22 points from the edge of the screen on a
 * phone without a home button.
 *
 * `mt-auto` against a page that is at least the screen's height: a short or
 * empty month would otherwise leave the bar right under its last block,
 * halfway up the screen, instead of at the foot where the thumb expects it.
 *
 * Sheets hide it through `.slide-away` under an open overlay.
 */
export function PhoneTabBar({ onOpenAccounts, onOpenSearch, onAdd, hidden = false }: PhoneTabBarProps) {
  const { search } = useLocation()
  const root = useRef<HTMLDivElement>(null)
  const compact = useCompactOnScroll(root)

  return (
    <div
      ref={root}
      data-hidden={hidden}
      className="slide-away pointer-events-none sticky bottom-0 z-20 mt-auto px-4 pt-6 pb-[max(0.5rem,calc(env(safe-area-inset-bottom)-0.75rem))]"
    >
      <div className="flex items-end justify-between gap-2.5">
        <nav
          aria-label="Principal"
          className={`glass pointer-events-auto flex h-16 min-w-0 items-center rounded-full p-1 ${compact ? '' : 'flex-1'}`}
        >
          <NavLink
            to={{ pathname: '/', search }}
            end
            className={({ isActive }) => tabClass(isActive, compact)}
          >
            <TabBody icon={CalendarIcon} label="Mês" compact={compact} />
          </NavLink>

          <NavLink
            to={{ pathname: '/stats', search }}
            className={({ isActive }) => tabClass(isActive, compact)}
          >
            <TabBody icon={ChartIcon} label="Despesas" compact={compact} />
          </NavLink>

          <button type="button" onClick={onOpenAccounts} className={tabClass(false, compact)}>
            <TabBody icon={WalletIcon} label="Contas" compact={compact} />
          </button>

          <button type="button" onClick={onOpenSearch} className={tabClass(false, compact)}>
            <TabBody icon={SearchIcon} label="Buscar" compact={compact} />
          </button>
        </nav>

        <button
          type="button"
          onClick={onAdd}
          aria-label="Adicionar lançamento"
          className="glass-tint pointer-events-auto grid size-16 shrink-0 place-items-center rounded-full text-on-fill"
        >
          <PlusIcon className="size-6" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  )
}

/**
 * One place in the capsule: the icon over its name, and a lens of glass under
 * it while it is the one on screen. Compact, every tab but that one folds to
 * nothing — `invisible` as well as narrow, so a folded tab cannot be tabbed to
 * or read out — and that one keeps only its icon.
 */
function tabClass(active: boolean, compact: boolean): string {
  const folded = compact && !active
  const width = folded ? 'invisible w-0 opacity-0' : compact ? 'w-14' : 'w-14 flex-1'
  const tone = active ? 'glass-lens text-accent-ink' : 'text-ink'

  return `glass-morph flex h-14 min-w-0 shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-full ${width} ${tone}`
}

function TabBody({ icon: Icon, label, compact }: { icon: AppIcon; label: string; compact: boolean }) {
  return (
    <>
      <Icon className="size-[1.375rem] shrink-0" strokeWidth={1.9} />

      <span
        className={`glass-morph text-[0.625rem] leading-none font-semibold whitespace-nowrap ${
          compact ? 'max-h-0 opacity-0' : 'max-h-3 opacity-100'
        }`}
      >
        {label}
      </span>
    </>
  )
}

/**
 * True while the list is being read downwards, false once the reader turns
 * back up or reaches the end — the cue the system bar minimises on.
 *
 * A few pixels of slack each way, or the hand's tremor on a slow scroll flips
 * it back and forth.
 */
function useCompactOnScroll(anchor: RefObject<HTMLElement | null>): boolean {
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const scroller = anchor.current?.closest<HTMLElement>('.app-scroll')

    if (!scroller) return

    let last = scroller.scrollTop

    function onScroll() {
      const y = scroller!.scrollTop
      const delta = y - last
      const atEnd = y + scroller!.clientHeight >= scroller!.scrollHeight - 24

      if (y < 80 || atEnd || delta < -6) {
        setCompact(false)
      } else if (delta > 6) {
        setCompact(true)
      }

      if (Math.abs(delta) > 6) last = y
    }

    scroller.addEventListener('scroll', onScroll, { passive: true })

    return () => scroller.removeEventListener('scroll', onScroll)
  }, [anchor])

  return compact
}
