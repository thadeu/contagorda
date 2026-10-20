import { forwardRef } from 'react'
import { CloseIcon, SearchIcon } from '@/ui/icons'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  onFocus: () => void
  onBlur: () => void
  onCancel: () => void
}

/**
 * The platform's search field: a solid capsule in the surface colour of the
 * theme — glass let the rows and the dark fade at the foot show through, so
 * it read as dim in light and nearly invisible in dark — with a
 * magnifier leading and a clear button once something is typed. There is no
 * "Cancelar": the bar takes the whole width, and closing the keyboard with the
 * field empty is what puts it away. The capsule is the platform's shape — a
 * search bar at the foot of a screen is one people already know.
 *
 * `enterKeyHint` turns the keyboard's return key into "Buscar". The search
 * itself has already happened by then; the key only dismisses the keyboard.
 */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { value, onChange, onFocus, onBlur, onCancel },
  ref,
) {
  return (
    <div className="flex items-center gap-2">
      <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface card-shadow pr-3 pl-4">
        <SearchIcon className="size-5 shrink-0 text-muted" strokeWidth={2} aria-hidden="true" />

        <input
          ref={ref}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Buscar"
          aria-label="Buscar lançamentos"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()

            if (event.key === 'Escape') onCancel()
          }}
          className="search-field min-w-0 flex-1 bg-transparent text-[1.0625rem] text-ink outline-none placeholder:text-muted"
        />

        {value !== '' && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Limpar busca"
            className="grid size-6 shrink-0 place-items-center rounded-full bg-faint/60 text-canvas"
          >
            <CloseIcon className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </label>
    </div>
  )
})
