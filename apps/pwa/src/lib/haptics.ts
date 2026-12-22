import { impactFeedback, notificationFeedback, selectionFeedback } from '@tauri-apps/plugin-haptics'
import { useSyncExternalStore } from 'react'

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

const KEY = 'contagorda:haptics'

const listeners = new Set<() => void>()

/** On until somebody turns it off. The choice is per device, like the theme. */
export function isHapticsEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.removeItem(KEY)
    } else {
      localStorage.setItem(KEY, 'off')
    }
  } catch (error) {
    console.warn('[haptics] could not persist the setting', error)
  }

  listeners.forEach((listener) => listener())
}

export function useHapticsEnabled(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)

      return () => listeners.delete(listener)
    },
    isHapticsEnabled,
    () => true,
  )
}

/** Short enough to read as a tick rather than as an alert. */
const MS = 8

/** A single light tick. For a selection changing, and nothing heavier. */
export function tick(): void {
  if (!isHapticsEnabled()) return

  if (isNative()) {
    send(selectionFeedback)

    return
  }

  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return

  navigator.vibrate(MS)
}

/** A button under the finger. Native only. */
export function tap(): void {
  if (isNative()) send(() => impactFeedback('light'))
}

/** A gesture that reached the point where letting go does something. Native only. */
export function thud(): void {
  if (isNative()) send(() => impactFeedback('medium'))
}

/**
 * A drag that goes past the point where letting go does something, in either
 * direction. Felt once, at the crossing, and again only after coming back.
 */
export function thudPast(threshold: number, before: number, after: number): void {
  if (Math.abs(before) <= threshold && Math.abs(after) > threshold) thud()
}

/** Something was finished: a bill that is now paid. Native only. */
export function done(): void {
  if (isNative()) send(() => notificationFeedback('success'))
}

/**
 * Gives every button of the native app its light touch.
 *
 * On the click and not on the finger landing: most rows of the lists are
 * buttons, and a scroll that starts on one is not a tap. In the capture phase,
 * because a sheet stops its events from travelling up.
 */
export function feelButtons(): void {
  if (!isNative()) return

  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && event.target.closest('button, a[href]')) tap()
    },
    { capture: true, passive: true },
  )
}

/** An iPad, or vibration turned off in the settings, answers with an error. */
function send(feedback: () => Promise<unknown>): void {
  if (!isHapticsEnabled()) return

  feedback().catch(() => undefined)
}
