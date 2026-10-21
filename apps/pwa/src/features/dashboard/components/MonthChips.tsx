import { useEffect, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { monthKey, monthLabel, monthShortLabel, shiftMonth, todayIso } from '@/lib/dates'
import { useMonthsWithData } from '@/features/transactions/hooks'
import { MonthPicker } from './MonthPicker'

interface MonthChipsProps {
  month: string
  onChange: (month: string) => void
  /** How many months either side of the chosen one, as [before, after]. Desktop only. */
  span?: [number, number]
  /** `row` scrolls along the phone's width; `segment` is the desktop's single pill. */
  variant?: 'row' | 'segment'
}

/** Months added at a time when the row is scrolled near either end. */
const CHUNK = 12

/** How close to an end, in pixels, before the next chunk is added. */
const EDGE = 480

/**
 * The months around the chosen one, each a tap away.
 *
 * Nearly every move is to a month near this one, so they are on the screen
 * rather than behind a sheet. The current month carries a dot when it is not
 * the chosen one, so the way back is visible without a button of its own.
 *
 * On the phone the row grows as it is scrolled: near either side another year
 * of months is added there, so looking ahead to next December, or back to
 * where you started, is a swipe and never a run of taps. It stops at the first
 * and the last month that hold a row — past them there is nothing to find,
 * and a row without ends ran all the way back to 1970. The current month and
 * the chosen one always count as inside, so neither is ever cut off. The calendar stays beside
 * the row, outside it, for the jump to a month far away and for copying one.
 */
export function MonthChips({ month, onChange, span = [3, 2], variant = 'row' }: MonthChipsProps) {
  if (variant === 'segment') return <MonthSegment month={month} onChange={onChange} span={span} />

  return <MonthRow month={month} onChange={onChange} />
}

function MonthRow({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const [range, setRange] = useState(() => around(month, 0))
  const row = useRef<HTMLDivElement>(null)
  const chosenChip = useRef<HTMLButtonElement>(null)
  const widthBeforePrepend = useRef<number | null>(null)
  const following = useRef(true)
  const centred = useRef<{ month: string; epoch: number } | null>(null)

  const { first, final } = useBounds(month)

  const end = shiftMonth(range.from, range.count - 1)
  const months = Array.from({ length: range.count }, (_, i) => shiftMonth(range.from, i)).filter(
    (option) => option >= first && option <= final,
  )

  /*
   * A month chosen from the sheet can land outside what the row holds. Rather
   * than grow the row to reach it, start a fresh one around it.
   */
  if (month < range.from || month > end) {
    setRange(around(month, range.epoch + 1))
  }

  /*
   * Months added on the left push everything right. Moving the scroll by the
   * width they added keeps the chip under the finger where it was.
   */
  useLayoutEffect(() => {
    const element = row.current
    const before = widthBeforePrepend.current

    if (!element || before === null) return

    element.scrollLeft += element.scrollWidth - before
    widthBeforePrepend.current = null
  }, [range.from])

  /*
   * The chosen month in the middle of the row, so the months either side are
   * both in reach.
   *
   * The row keeps following it until someone takes hold of the row. The first
   * layout is not the last: the months before the first row are dropped once
   * the server says which months exist, and the font arriving changes every
   * chip's width — each moved the chosen month off centre on the first load.
   * So it centres again on each of those, at once, and only a tap on another
   * month slides, so that move can be followed.
   */
  const firstShown = months[0]
  const shown = months.length

  useLayoutEffect(() => {
    const previous = centred.current
    const moved = previous !== null && (previous.month !== month || previous.epoch !== range.epoch)

    if (moved) following.current = true

    centred.current = { month, epoch: range.epoch }

    if (!following.current) return

    centre(row.current, chosenChip.current, moved ? 'smooth' : 'auto')
  }, [month, range.epoch, firstShown, shown])

  useEffect(() => {
    let live = true

    document.fonts?.ready.then(() => {
      if (live && following.current) centre(row.current, chosenChip.current, 'auto')
    })

    return () => {
      live = false
    }
  }, [])

  function letGo() {
    following.current = false
  }

  function grow() {
    const element = row.current

    if (!element || widthBeforePrepend.current !== null) return

    if (element.scrollLeft < EDGE && range.from > first) {
      widthBeforePrepend.current = element.scrollWidth
      setRange((current) => ({
        ...current,
        from: shiftMonth(current.from, -CHUNK),
        count: current.count + CHUNK,
      }))

      return
    }

    if (element.scrollLeft + element.clientWidth > element.scrollWidth - EDGE && end < final) {
      setRange((current) => ({ ...current, count: current.count + CHUNK }))
    }
  }

  return (
    <div className="flex items-center gap-1.5 py-2.5 pr-4">
      <div
        ref={row}
        onScroll={grow}
        onTouchStart={letGo}
        onWheel={letGo}
        onPointerDown={letGo}
        className="relative flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pl-4"
      >
        {months.map((option) => (
          <MonthChip
            key={option}
            ref={option === month ? chosenChip : undefined}
            month={option}
            chosen={option === month}
            onChange={onChange}
          />
        ))}
      </div>

      <MonthPicker month={month} onChange={onChange} tone="chip" />
    </div>
  )
}

function centre(row: HTMLElement | null, chip: HTMLElement | null, behavior: ScrollBehavior) {
  if (!row || !chip) return

  row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior })
}

/**
 * The first and the last month the row may reach: the months of the earliest
 * and the latest rows, widened to take in today and the chosen month. Until
 * the list of months arrives the row holds only what it starts with, a year
 * either side, rather than guess.
 */
function useBounds(month: string) {
  const withData = useMonthsWithData()
  const current = monthKey(todayIso())
  const known = withData.data

  if (!known) return { first: shiftMonth(month, -CHUNK), final: shiftMonth(month, CHUNK) }

  const keys = [...known, current, month].sort()

  return { first: keys[0], final: keys[keys.length - 1] }
}

/**
 * A fresh row around a month: a year either side. `epoch` counts the fresh
 * starts, so centring runs again after one even when the month is unchanged.
 */
function around(month: string, epoch: number) {
  return { from: shiftMonth(month, -CHUNK), count: CHUNK * 2 + 1, epoch }
}

function MonthSegment({
  month,
  onChange,
  span,
}: {
  month: string
  onChange: (month: string) => void
  span: [number, number]
}) {
  const [before, after] = span
  const months = Array.from({ length: before + after + 1 }, (_, i) => shiftMonth(month, i - before))

  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface p-1">
      {months.map((option) => (
        <MonthChip key={option} month={option} chosen={option === month} onChange={onChange} segment />
      ))}

      <MonthPicker month={month} onChange={onChange} tone="chip" />
    </div>
  )
}

function MonthChip({
  ref,
  month,
  chosen,
  onChange,
  segment = false,
}: {
  ref?: Ref<HTMLButtonElement>
  month: string
  chosen: boolean
  onChange: (month: string) => void
  segment?: boolean
}) {
  const current = month === monthKey(todayIso())

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onChange(month)}
      aria-pressed={chosen}
      aria-label={monthLabel(month)}
      className={`relative h-9 shrink-0 rounded-full px-4 text-sm first-letter:uppercase ${
        chosen
          ? 'bg-ink font-semibold text-canvas'
          : segment
            ? 'font-medium text-muted hover:text-ink'
            : 'border border-line bg-surface font-medium text-muted'
      }`}
    >
      {monthShortLabel(month)}

      {current && !chosen && (
        <span aria-hidden="true" className="absolute top-1.5 right-2 size-1.5 rounded-full bg-accent" />
      )}
    </button>
  )
}
