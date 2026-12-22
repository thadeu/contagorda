import { impactFeedback } from '@tauri-apps/plugin-haptics'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { feelButtons, thudPast } from '@/lib/haptics'

vi.mock('@tauri-apps/plugin-haptics', () => ({
  impactFeedback: vi.fn().mockResolvedValue(undefined),
  notificationFeedback: vi.fn().mockResolvedValue(undefined),
  selectionFeedback: vi.fn().mockResolvedValue(undefined),
}))

beforeEach(() => {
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
