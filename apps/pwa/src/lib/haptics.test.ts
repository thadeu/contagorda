import { impactFeedback, notificationFeedback, selectionFeedback } from '@tauri-apps/plugin-haptics'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { done, feelButtons, setHapticsEnabled, thudPast, tick } from '@/lib/haptics'

vi.mock('@tauri-apps/plugin-haptics', () => ({
  impactFeedback: vi.fn().mockResolvedValue(undefined),
  notificationFeedback: vi.fn().mockResolvedValue(undefined),
  selectionFeedback: vi.fn().mockResolvedValue(undefined),
}))

beforeEach(() => {
  localStorage.clear()
  document.body.innerHTML = '<button><span>Editar</span></button><p>Texto</p>'
})

afterEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

function click(selector: string) {
  document.querySelector<HTMLElement>(selector)!.click()
}

test('a browser feels nothing', () => {
  feelButtons()
  click('button')
  thudPast(70, 60, 80)

  expect(impactFeedback).not.toHaveBeenCalled()
})

test('in the app a button is felt, and text is not', () => {
  Object.assign(window, { __TAURI_INTERNALS__: {} })
  feelButtons()

  click('p')
  expect(impactFeedback).not.toHaveBeenCalled()

  click('span')
  expect(impactFeedback).toHaveBeenCalledExactlyOnceWith('light')
})

test('a drag is felt at the crossing only, both ways', () => {
  Object.assign(window, { __TAURI_INTERNALS__: {} })

  thudPast(70, 10, 60)
  thudPast(70, 80, 90)
  thudPast(70, 90, 40)
  expect(impactFeedback).not.toHaveBeenCalled()

  thudPast(70, 60, 80)
  thudPast(70, -60, -80)
  expect(impactFeedback).toHaveBeenCalledTimes(2)
})

test('turned off, nothing is felt until it is turned on again', () => {
  Object.assign(window, { __TAURI_INTERNALS__: {} })
  setHapticsEnabled(false)

  tick()
  done()
  thudPast(70, 60, 80)

  expect(selectionFeedback).not.toHaveBeenCalled()
  expect(notificationFeedback).not.toHaveBeenCalled()
  expect(impactFeedback).not.toHaveBeenCalled()

  setHapticsEnabled(true)
  tick()

  expect(selectionFeedback).toHaveBeenCalledTimes(1)
})
