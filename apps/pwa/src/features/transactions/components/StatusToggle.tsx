import { PaidIcon, PendingIcon } from '@/ui/icons'
import type { AppIcon } from '@/ui/icons'
import type { Status } from '@/features/transactions/useStatusFilter'

interface StatusToggleProps {
  status: Status
  onChange: (status: Status) => void
}

const OPTIONS: { value: Status; label: string; icon: AppIcon; active: string }[] = [
  { value: 'pending', label: 'A pagar', icon: PendingIcon, active: 'bg-ink text-canvas' },
  { value: 'paid', label: 'Pagos', icon: PaidIcon, active: 'bg-ink text-canvas' },
]

/**
 * Which list is showing, beside the button that adds to it.
 *
 * It used to live inside the filter sheet, two taps deep, which is where a
 * question asked once a session belongs — except this one is asked constantly:
 * the flick from what is owed to what has been paid is the main thing the list
 * is for. Two icons in one pill, the same height as the buttons beside it, so
 * the state is always visible and never costs a sheet to change.
 */
export function StatusToggle({ status, onChange }: StatusToggleProps) {
  return (
    <div role="group" aria-label="Situação" className="flex h-9 shrink-0 rounded-full bg-sunken p-[3px]">
      {OPTIONS.map(({ value, label, icon: Icon, active: activeClass }) => {
        const active = value === status

        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={`flex items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium transition-colors ${
              active ? activeClass : 'text-muted'
            }`}
          >
            <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </div>
  )
}
