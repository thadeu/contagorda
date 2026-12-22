import { impactFeedback, notificationFeedback, selectionFeedback } from '@tauri-apps/plugin-haptics'

import { isNative } from '@/lib/native'

/**
 * A tap you feel, where the platform allows one.
 *
 * The native app has the taptic engine, and every kind of touch below is the one
 * iOS uses for the same thing. A browser has no haptics API: `navigator.vibrate`
 * works on Android, and Safari has never shipped it, so the PWA on an iPhone stays
 * still. The switch-styled checkbox of iOS 17.4, toggled from script, was tested on
 * the device and does nothing.
 *
 * So this is a request, not a call. Nothing above it branches on whether it
 * worked, and nothing is ever communicated by feel alone — on the history chart
 * the month is already said by the lit column, the figure and the label.
 */

/** Short enough to read as a tick rather than as an alert. */
const MS = 8

/** A single light tick. For a selection changing, and nothing heavier. */
export function tick(): void {
  if (isNative()) {
    send(selectionFeedback())

    return
  }

  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return

  navigator.vibrate(MS)
}

/** A gesture that reached the point where letting go does something. Native only. */
export function thud(): void {
  if (isNative()) send(impactFeedback('medium'))
}

/** Something was finished: a bill that is now paid. Native only. */
export function done(): void {
  if (isNative()) send(notificationFeedback('success'))
}

/** An iPad, or vibration turned off in the settings, answers with an error. */
function send(feedback: Promise<unknown>): void {
  feedback.catch(() => undefined)
}
