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
 * The tab bar, turned into a search field: the same capsule at the same size,
 * with the magnifier leading and a clear button once something is typed, and
 * beside it a round button in the place of "+" that closes the search — the
 * way the platform's search tab opens in its own bar.
 *
 * Denser glass than the bar's. The bar sits over the list; the field sits
 * over the list and the keyboard's edge, and at the bar's translucency the
 * rows behind it competed with what is being typed.
 *
 * `enterKeyHint` turns the keyboard's return key into "Buscar". The search
 * itself has already happened by then; the key only dismisses the keyboard.
 */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { value, onChange, onFocus, onBlur, onCancel },
  ref,
) {
  return (
    <div className="flex items-center gap-2.5">
      <label className="glass-field flex h-16 min-w-0 flex-1 items-center gap-3 rounded-full pr-4 pl-5">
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

      <button
        type="button"
        onClick={onCancel}
        aria-label="Fechar busca"
        className="glass-field grid size-16 shrink-0 place-items-center rounded-full text-ink"
      >
        <CloseIcon className="size-6" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
})
