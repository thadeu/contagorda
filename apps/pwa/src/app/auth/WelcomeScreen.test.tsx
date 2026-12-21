import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { redirectToSignIn } from '@/app/auth/signIn'
import { WelcomeScreen } from '@/app/auth/WelcomeScreen'

vi.mock('@/app/auth/signIn', () => ({ redirectToSignIn: vi.fn(), redirectToSignUp: vi.fn() }))

beforeEach(() => {
  // jsdom has no matchMedia, and the frame asks it whether this is a desktop.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function tapSignIn() {
  render(<WelcomeScreen />)
  fireEvent.click(screen.getByText('Já tenho uma conta'))
}

test('the buttons come back when the sheet is closed', async () => {
  vi.mocked(redirectToSignIn).mockResolvedValue('closed')
  tapSignIn()

  expect(screen.getByText('Abrindo…')).toHaveProperty('disabled', true)

  await waitFor(() => expect(screen.getByText('Já tenho uma conta')).toHaveProperty('disabled', false))

  expect(screen.queryByRole('alert')).toBeNull()
})

test('a failure says so and lets the person try again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.mocked(redirectToSignIn).mockRejectedValue(new Error('offline'))
  tapSignIn()

  expect((await screen.findByRole('alert')).textContent).toContain('Tente de novo')
  expect(screen.getByText('Já tenho uma conta')).toHaveProperty('disabled', false)
})

test('the buttons stay off while the page leaves', async () => {
  vi.mocked(redirectToSignIn).mockResolvedValue('leaving')
  tapSignIn()

  await Promise.resolve()

  expect(screen.getByText('Abrindo…')).toHaveProperty('disabled', true)
})
