import { selectionFeedback } from '@tauri-apps/plugin-haptics'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { isHapticsEnabled } from '@/lib/haptics'
import { HapticsSwitch } from '@/ui/HapticsSwitch'

vi.mock('@tauri-apps/plugin-haptics', () => ({
  impactFeedback: vi.fn().mockResolvedValue(undefined),
  notificationFeedback: vi.fn().mockResolvedValue(undefined),
  selectionFeedback: vi.fn().mockResolvedValue(undefined),
}))

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

test('is not offered in a browser', () => {
  render(<HapticsSwitch />)

  expect(screen.queryByText('Vibração')).toBeNull()
})

test('starts on, turns off, and answers with one tick when it is back on', () => {
  Object.assign(window, { __TAURI_INTERNALS__: {} })
  render(<HapticsSwitch />)

  const control = screen.getByRole('checkbox', { name: 'Vibração' })

  expect((control as HTMLInputElement).checked).toBe(true)

  fireEvent.click(control)
  expect(isHapticsEnabled()).toBe(false)
  expect(screen.getByText('Desligada')).toBeTruthy()

  vi.mocked(selectionFeedback).mockClear()

  fireEvent.click(control)
  expect(isHapticsEnabled()).toBe(true)
  expect(selectionFeedback).toHaveBeenCalledTimes(1)
})
