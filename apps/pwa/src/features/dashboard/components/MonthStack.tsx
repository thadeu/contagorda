import { formatBRL, splitBRL } from '@/lib/money'
import { monthLabel } from '@/lib/dates'

interface MonthSummaryProps {
  month: string
  remainingCents: number
  paidCents: number
  totalCents: number
  incomeCents: number
  paidCount: number
  count: number
  /**
   * The desktop card: a larger figure and three stats under it, where the
   * phone has room for one line.
   */
  wide?: boolean
  className?: string
}

/**
 * The month's one coloured card: what is still to pay.
 *
 * White on the accent in every part of it. A figure in the income green on
 * cobalt is two strong colours arguing, so the sign of the leftover is carried
 * by its words instead.
 */
export function MonthSummary({
  month,
  remainingCents,
  paidCents,
  totalCents,
  incomeCents,
  paidCount,
  count,
  wide = false,
  className = '',
}: MonthSummaryProps) {
  const { head, tail } = splitBRL(remainingCents)
  const progress = totalCents === 0 ? 0 : Math.min(paidCents / totalCents, 1)
  const clear = totalCents > 0 && remainingCents === 0
  const monthName = monthLabel(month).replace(/ de \d+$/, '')

  return (
    <section
      className={`flex flex-col rounded-card bg-inverse text-white ${
        wide ? 'gap-[1.125rem] px-7 py-6' : 'gap-4 px-[1.375rem] pt-[1.375rem] pb-5'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.8125rem] font-medium text-white/75">
          {clear ? 'Tudo pago' : wide ? 'Falta pagar' : `Falta pagar em ${monthName}`}
        </p>

        {count > 0 && (
          <p className="tnum shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">
            {paidCount} de {count} pagos
          </p>
        )}
      </div>

      <p className="tnum flex items-baseline gap-1.5 leading-none whitespace-nowrap">
        <span className={`font-medium text-white/75 ${wide ? 'text-2xl' : 'text-xl'}`}>R$</span>
        <span
          className={`font-semibold tracking-[-0.035em] ${wide ? 'text-[3.75rem]' : 'text-[2.875rem]'}`}
        >
          {head.replace(/^R\$\s/, '')}
          <span className="text-[0.56em]">{tail}</span>
        </span>
      </p>

      <ProgressTrack value={progress} thick={wide} />

      {wide ? (
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Pago" value={formatBRL(paidCents)} />
          <Stat label="Total do mês" value={formatBRL(totalCents)} />
          <Leftover cents={incomeCents - totalCents} incomeCents={incomeCents} />
        </div>
      ) : (
        <div className="tnum flex justify-between gap-3 text-xs text-white/75">
          <span>Pago {formatBRL(paidCents)}</span>
          <span>Total {formatBRL(totalCents)}</span>
        </div>
      )}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-white/75">{label}</span>
      <span className="tnum truncate text-[1.0625rem] font-semibold">{value}</span>
    </div>
  )
}

/**
 * Income minus expenses. With no income at all there is nothing to subtract
 * from, so it says so rather than show a shortfall against a month not filled
 * in.
 */
function Leftover({ cents, incomeCents }: { cents: number; incomeCents: number }) {
  if (incomeCents === 0) return <Stat label="Sobra prevista" value="Sem receitas" />

  return (
    <Stat
      label={cents >= 0 ? 'Sobra prevista' : 'Falta cobrir'}
      value={formatBRL(Math.abs(cents))}
    />
  )
}

/** Paid is solid white; what is still to pay is the card showing through. */
function ProgressTrack({ value, thick }: { value: number; thick: boolean }) {
  const height = thick ? 'h-2.5' : 'h-2'

  return (
    <div
      className={`${height} overflow-hidden rounded-full bg-white/20`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-label="Parte do mês já paga"
    >
      <div className={`${height} rounded-full bg-white`} style={{ width: `${value * 100}%` }} />
    </div>
  )
}
