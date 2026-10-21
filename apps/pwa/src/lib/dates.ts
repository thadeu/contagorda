/**
 * Dates are ISO `YYYY-MM-DD` strings, never Date objects, everywhere they
 * travel. A transaction happens on a calendar day, not at an instant, and
 * putting it through `new Date()` drags a timezone in — which is how an expense
 * entered late at night ends up filed under the day before.
 */
export type IsoDate = string

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function todayIso(): IsoDate {
  const now = new Date()

  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export function toIso(year: number, month: number, day: number): IsoDate {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parts(date: IsoDate) {
  const [year, month, day] = date.split('-').map(Number)

  return { year, month, day }
}

export function monthKey(date: IsoDate): string {
  return date.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)

  return `${MONTHS[month - 1]} de ${year}`
}

/**
 * Three letters and the year only when it changes.
 *
 * A chart of ten years cannot repeat "de 2026" under every bar — the year is
 * what separates one January from the next, and the month is what separates the
 * bars within a year. January carries both; everything else carries one.
 */
export function monthShortLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const name = MONTHS[month - 1].slice(0, 3)

  return month === 1 ? `${name} ${String(year).slice(2)}` : name
}

/** "out 26": the month and its year, for a chart whose columns cross years. */
export function monthTag(key: string): string {
  const [year, month] = key.split('-').map(Number)

  return `${MONTHS[month - 1].slice(0, 3)} ${String(year).slice(2)}`
}

export function shiftMonth(key: string, delta: number): string {
  const [year, month] = key.split('-').map(Number)
  const index = year * 12 + (month - 1) + delta

  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

export function dayLabel(date: IsoDate): string {
  const { year, month, day } = parts(date)
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]

  return `${String(day).padStart(2, '0')} ${weekday}`
}

export function isToday(date: IsoDate): boolean {
  return date === todayIso()
}

export function isFuture(date: IsoDate): boolean {
  return date > todayIso()
}

const MONTHS_SHORT = MONTHS.map((name) => name.slice(0, 3))

/**
 * A day as a heading: "Hoje · ter, 20 out", "Ontem · seg, 19 out", or just
 * "qua, 15 out". The relative word is the one people use; the date stays so the
 * heading still reads once today has moved on.
 */
export function dayHeading(date: IsoDate): string {
  const { year, month, day } = parts(date)
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  const label = `${weekday}, ${day} ${MONTHS_SHORT[month - 1]}`

  const today = parts(todayIso())
  const offset =
    (Date.UTC(year, month - 1, day) - Date.UTC(today.year, today.month - 1, today.day)) / 86_400_000

  if (offset === 0) return `Hoje · ${label}`

  if (offset === -1) return `Ontem · ${label}`

  if (offset === 1) return `Amanhã · ${label}`

  return label
}
