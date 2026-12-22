import { setHapticsEnabled, tick, useHapticsEnabled } from '@/lib/haptics'
import { isNative } from '@/lib/native'
import { Switch } from '@/ui/Switch'

/**
 * The vibration, as a row in the profile sheet.
 *
 * Only in the native app: a browser on an iPhone has nothing to turn off.
 * Turning it on answers with a tick, because a setting about touch is best
 * confirmed by touch.
 */
export function HapticsSwitch() {
  const enabled = useHapticsEnabled()

  if (!isNative()) return null

  function handleChange(next: boolean) {
    setHapticsEnabled(next)

    if (next) tick()
  }

  return (
    <div className="flex min-h-13 items-center justify-between gap-3 px-4">
      <span className="min-w-0">
        <span className="block text-[0.9375rem] font-medium text-ink">Vibração</span>
        <span className="block text-xs text-muted">{enabled ? 'Ao tocar e arrastar' : 'Desligada'}</span>
      </span>

      <Switch checked={enabled} onChange={handleChange} label="Vibração" />
    </div>
  )
}
