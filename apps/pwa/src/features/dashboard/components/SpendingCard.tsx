import { useLocation, useNavigate } from 'react-router'
import { SLICE_COLORS, useCategoryTotals } from '../useCategoryTotals'

/**
 * Where most of the month went, and the way into the statistics screen.
 *
 * The name of the largest category is the figure here, not the total: the
 * total is already the coloured card's subject, and "Moradia" answers the
 * question people bring to a second card.
 */
export function SpendingCard({ month }: { month: string }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { slices } = useCategoryTotals(month, 2)

  return (
    <button
      type="button"
      onClick={() => navigate({ pathname: '/stats', search })}
      className="flex h-full w-full flex-col gap-1.5 rounded-[1.375rem] border border-line bg-surface p-3.5 text-left"
    >
      <span className="flex items-center gap-1.5 text-xs text-muted">
        <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
        Maior gasto
      </span>

      <span className="truncate text-[1.1875rem] font-semibold tracking-[-0.02em] text-ink">
        {slices[0] ? calm(slices[0].name) : 'Nenhum ainda'}
      </span>

      <span className="mt-auto flex h-1.5 gap-[3px]" aria-hidden="true">
        {slices.length === 0 ? (
          <span className="h-1.5 flex-1 rounded-full bg-sunken" />
        ) : (
          slices.map((slice, index) => (
            <span
              key={slice.key}
              style={{ flexGrow: slice.share }}
              className={`h-1.5 rounded-full ${SLICE_COLORS[index] ?? 'bg-sunken'}`}
            />
          ))
        )}
      </span>
    </button>
  )
}

/**
 * A name typed in capitals, set in sentence case for the one place it is the
 * large figure on a card. "CARTAO CREDITO" at that size is shouting; the list
 * below keeps the name as it was typed.
 */
function calm(name: string): string {
  if (name !== name.toLocaleUpperCase('pt-BR')) return name

  const lower = name.toLocaleLowerCase('pt-BR')

  return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1)
}
