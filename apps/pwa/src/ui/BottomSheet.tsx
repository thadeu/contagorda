import { useEffect, useRef, useState, type ReactNode } from 'react'
import { thudPast } from '@/lib/haptics'
import type { AppIcon } from './icons'
import { useBodyScrollLock } from './useBodyScrollLock'
import { useDragLock } from './useDragLock'
import { useScrollable } from './useScrollable'
import { Portal } from './Portal'
import { useEnter } from './useEnter'
import { useExit } from './useExit'
import { useTouchScrollGuard } from './useTouchScrollGuard'
import { SidePanel } from './SidePanel'
import { usePanelHost } from '@/app/layout/panelHost'

interface BottomSheetProps {
  title: string
  subtitle?: string
  /**
   * Whether the title is drawn as well as announced.
   *
   * A sheet whose rows already say what they are does not need a word above
   * them repeating it. The dialog keeps the name either way — it is what a
   * screen reader announces on the way in, and dropping it to save a line of
   * pixels would take the label with it.
   */
  showTitle?: boolean
  onClose: () => void
  /**
   * Whether pulling up opens a taller detent.
   *
   * Only worth it when there is more to see — a long list. A sheet holding three
   * actions that grows to fill the screen is empty space pretending to be
   * content, and the gesture teaches nothing because nothing changes.
   */
  expandable?: boolean
  /** Controls that belong to the sheet itself, on the title's line. */
  actions?: ReactNode
  /**
   * Sits under the heading and drags with it.
   *
   * For anything that is read rather than tapped. The handle is four pixels of
   * drawn line and the heading is barely more; a sheet whose only grab area is
   * its title asks for precision the gesture does not need, when the whole top
   * of it is doing nothing else.
   */
  grab?: ReactNode
  /**
   * Pinned under the content, out of the scroll, so it is where the thumb or the
   * pointer expects it however long the list above is.
   *
   * A function, given the sheet's own way of closing. A button that dismissed
   * the sheet by unmounting it would skip the exit, and the sheet would vanish
   * where every other way of closing one slides away.
   */
  footer?: (close: () => void) => ReactNode
  children: ReactNode
}

/** Far enough that a scroll gesture does not trigger a detent by accident. */
const THRESHOLD = 70

/** The two heights of an expandable sheet, as a share of the viewport. */
const COMPACT = 75
const EXPANDED = 92

/**
 * Actions come to the thumb rather than the thumb going to them.
 *
 * A drag anywhere in here that is not scrolling the sheet's own content is
 * cancelled outright, or iOS spends it on the page underneath and the app
 * appears to travel with the sheet.
 *
 * The panel follows the finger while dragging — direct manipulation, not
 * animation — and only the release travels. Pulling down closes; on an
 * expandable sheet it steps back to compact first, because going from full
 * height to dismissed in one gesture would throw away a list someone had just
 * opened up to read.
 */
export function BottomSheet(props: BottomSheetProps) {
  const host = usePanelHost()

  /*
   * The phone sheet pads its panel by p-2 and the rows inside expect that inset.
   * `grab` sits in the phone header at p-2 plus px-3, so px-5 here keeps it on
   * the same edge — it holds details such as the category and the author, and
   * leaving it out is how the panel came to show less than the sheet.
   */
  if (host) {
    return (
      <SidePanel
        title={props.title}
        subtitle={props.subtitle}
        onClose={props.onClose}
        trailing={props.actions}
        footer={props.footer?.(props.onClose)}
        host={host}
      >
        {props.grab && <div className="px-5 pb-3">{props.grab}</div>}

        <div className="p-2">{props.children}</div>
      </SidePanel>
    )
  }

  return <SheetBottom {...props} />
}

function SheetBottom({
  title,
  subtitle,
  showTitle = true,
  onClose,
  expandable = false,
  actions,
  grab,
  footer,
  children,
}: BottomSheetProps) {
  const panel = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const startY = useRef<number | null>(null)

  const [expanded, setExpanded] = useState(false)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)

  const lock = useDragLock()
  const entered = useEnter()
  const { leaving, requestClose } = useExit(onClose)
  const [flung, setFlung] = useState(false)

  useBodyScrollLock()
  useTouchScrollGuard(overlay, content)
  useScrollable(content)

  /**
   * The gesture splits in two. Downward moves the whole panel toward being
   * dismissed; upward grows it, and only when there is a taller detent to grow
   * into. Both are driven live — a pull that stores up its effect until release
   * reads as a sheet that ignored you and then jumped.
   */
  const pulledUp = expandable ? Math.max(-offset, 0) : 0

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') requestClose()
    }

    document.addEventListener('keydown', onKey)
    panel.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKey)
    }
  }, [requestClose])

  /**
   * A drag starts anywhere on the panel except inside a list that can actually
   * scroll — which is what a native sheet does, and why one feels like an object
   * you can push rather than a window with a small handle on it. A scroller with
   * nothing to move is not an exception: the finger has to do something, and
   * moving the sheet is the only honest answer.
   */
  function draggableFrom(target: EventTarget | null): boolean {
    const node = content.current

    if (!node || !(target instanceof Node)) return true

    if (!node.contains(target)) return true

    return node.scrollHeight <= node.clientHeight
  }

  function handleTouchStart(event: React.TouchEvent) {
    /*
     * The innermost sheet takes the gesture and nobody else hears about it.
     * React dispatches through the component tree, where a sheet opened from
     * inside another one is its descendant however the portals arranged the DOM
     * — so without this, dragging the category sheet drags the transaction modal
     * underneath it, and every panel in the stack moves at once.
     *
     * Before the decision below and not after it: a gesture this panel declines
     * to drag with is still this panel's gesture. Scrolling a list inside a
     * sheet used to leak upward for exactly that reason — the sheet returned
     * early, the modal behind it heard a touch it could not see the origin of,
     * and the form moved while the list scrolled. It only showed once a list in
     * a sheet grew long enough to scroll at all.
     */
    event.stopPropagation()

    if (!draggableFrom(event.target)) return

    startY.current = event.touches[0].clientY
    setDragging(true)
    lock.start()
  }

  function handleTouchMove(event: React.TouchEvent) {
    event.stopPropagation()

    if (startY.current === null) return

    const delta = event.touches[0].clientY - startY.current

    // A fixed sheet does not answer an upward pull, so it does not invite one.
    const next = delta > 0 || expandable ? delta : 0

    // Upward there is somewhere to go only while the sheet is compact.
    if (next > 0 || !expanded) thudPast(THRESHOLD, offset, next)

    setOffset(next)
  }

  function handleTouchEnd(event: React.TouchEvent) {
    event.stopPropagation()

    if (offset > THRESHOLD) {
      if (expandable && expanded) {
        setExpanded(false)
      } else {
        setFlung(true)
        requestClose()
      }
    } else if (expandable && offset < -THRESHOLD) {
      setExpanded(true)
    }

    setOffset(0)
    setDragging(false)
    startY.current = null
    lock.end()
  }

  return (
    <Portal>
      <div ref={overlay} className="fixed inset-0 z-40 flex items-end justify-center">
      <button
        type="button"
        aria-label="Fechar"
        onClick={requestClose}
        className={`fade-in absolute inset-x-0 -inset-y-24 touch-none bg-black/45 ${
          entered && !leaving ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        ref={panel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-dragging={dragging}
        data-leaving={leaving && !flung}
        style={{
          transform:
            entered && !leaving ? `translateY(${Math.max(offset, 0)}px)` : 'translateY(100%)',
          height: expandable
            ? `clamp(${COMPACT}dvh, calc(${expanded ? EXPANDED : COMPACT}dvh + ${pulledUp}px), ${EXPANDED}dvh)`
            : undefined,
        }}
        className={`sheet-snap relative mx-2 mb-2 flex w-full max-w-md flex-col floating-sheet bg-overlay p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] outline-none ${
          expandable ? '' : 'max-h-[75dvh]'
        }`}
      >
        <header className="shrink-0 touch-none px-3 pt-2 pb-3 select-none">
          <div className="flex justify-center pb-3" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-ink/30" />
          </div>

          {(showTitle || subtitle || actions) && (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                {showTitle && <p className="truncate text-base font-semibold text-ink">{title}</p>}
                {subtitle && <p className="truncate pt-0.5 text-sm text-muted">{subtitle}</p>}
              </div>

              {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
            </div>
          )}

          {grab}
        </header>

        <div
          ref={content}
          className="sheet-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {children}
        </div>

        {footer && <div className="shrink-0 px-1 pt-2">{footer(requestClose)}</div>}

        <div className="footer-edge footer-edge-panel" aria-hidden="true" />
      </div>
      </div>
    </Portal>
  )
}

interface SheetActionCardProps {
  onClick: () => void
  label: string
  icon: AppIcon
  danger?: boolean
}

/**
 * A tall tile carrying a label and its icon.
 *
 * Used where two or three actions sit side by side: at that size the icon is
 * what the eye picks first on the second visit, and a row of text labels forces
 * a read every time. Full-width rows stay for list-shaped choices, where a grid
 * would only stretch one option across the screen.
 */
export function SheetActionCard({ onClick, label, icon: Icon, danger = false }: SheetActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-control px-3 ${
        danger ? 'bg-out/10 text-out' : 'bg-sunken text-ink'
      }`}
    >
      <span className="text-[0.9375rem] font-semibold">{label}</span>
      <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
    </button>
  )
}
