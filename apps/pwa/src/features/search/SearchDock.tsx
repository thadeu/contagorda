import { forwardRef, useState } from 'react'
import { FramePortal } from '@/ui/Portal'
import { SearchField } from './SearchField'
import { useKeyboardInset } from './useKeyboardInset'

interface SearchDockProps {
  open: boolean
  term: string
  onTermChange: (term: string) => void
  onClose: () => void
}

/**
 * The search bar at the foot of the month view, summoned by the magnifier in
 * the identity row.
 *
 * It narrows the list already on screen, letter by letter, and opens nothing:
 * the month is in memory, so there is no request to wait for and no second
 * screen to come back from. The term lives with the page — `DashboardPage` —
 * because the list is what reads it.
 *
 * Closed, it is still mounted, only moved below the screen and faded out. That
 * is what lets the page focus the field inside the tap on the magnifier — the
 * one moment iOS agrees to raise the keyboard. It goes away when the keyboard
 * is dismissed with nothing typed, when the term is cleared with the keyboard
 * down, or on Escape.
 *
 * Portalled into the frame rather than the scroller, so it is pinned to the
 * bottom of the screen and not to the bottom of the page. It rides on top of
 * the keyboard through `useKeyboardInset`.
 *
 * It moves as `.search-pop`: every other transition is switched off globally,
 * and a Tailwind `transition-*` here would be silently overruled.
 */
export const SearchDock = forwardRef<HTMLInputElement, SearchDockProps>(function SearchDock(
  { open, term, onTermChange, onClose },
  ref,
) {
  const [focused, setFocused] = useState(false)
  const keyboard = useKeyboardInset()

  function cancel() {
    onTermChange('')
    setFocused(false)
    onClose()

    if (ref && typeof ref !== 'function') ref.current?.blur()
  }

  function change(value: string) {
    onTermChange(value)

    if (value === '' && !focused) onClose()
  }

  function blur() {
    setFocused(false)

    if (term === '') onClose()
  }

  return (
    <FramePortal>
      <div
        data-open={open}
        aria-hidden={!open}
        style={{ bottom: keyboard }}
        className={`search-pop absolute inset-x-0 z-20 px-3.5 pt-3 pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-1rem))] ${
          open
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-[calc(100%+1rem)] scale-95 opacity-0'
        }`}
      >
        <SearchField
          ref={ref}
          value={term}
          onChange={change}
          onFocus={() => setFocused(true)}
          onBlur={blur}
          onCancel={cancel}
        />
      </div>
    </FramePortal>
  )
})
