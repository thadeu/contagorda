import { authenticate, checkStatus } from '@tauri-apps/plugin-biometric'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { enrollBiometric, isBiometricAvailable, isBiometricEnabled, verifyBiometric } from '@/app/lock/biometric'

vi.mock('@tauri-apps/plugin-biometric', () => ({ authenticate: vi.fn(), checkStatus: vi.fn() }))

beforeEach(() => {
  localStorage.clear()
  Object.assign(window, { __TAURI_INTERNALS__: {} })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

test('asks the system if the phone can do it', async () => {
  vi.mocked(checkStatus).mockResolvedValue({ isAvailable: true, biometryType: 2 })

  await expect(isBiometricAvailable()).resolves.toBe(true)
})

test('turns on only after the face passes', async () => {
  vi.mocked(authenticate).mockRejectedValueOnce({ code: 'userCancel' })

  await expect(enrollBiometric('Ana')).resolves.toBe(false)
  expect(isBiometricEnabled()).toBe(false)

  vi.mocked(authenticate).mockResolvedValueOnce(undefined)

  await expect(enrollBiometric('Ana')).resolves.toBe(true)
  expect(isBiometricEnabled()).toBe(true)
})

test.each([
  ['userCancel', 'refused'],
  ['authenticationFailed', 'refused'],
  ['biometryLockout', 'refused'],
  ['a code nobody has seen', 'refused'],
  ['passcodeNotSet', 'unavailable'],
])('%s is %s', async (code, result) => {
  localStorage.setItem('contagorda:biometric', 'native')
  vi.mocked(authenticate).mockRejectedValue({ code })

  await expect(verifyBiometric()).resolves.toBe(result)
})

test('two checks at once show one prompt', async () => {
  localStorage.setItem('contagorda:biometric', 'native')
  vi.mocked(authenticate).mockResolvedValue(undefined)

  await expect(Promise.all([verifyBiometric(), verifyBiometric()])).resolves.toEqual(['passed', 'passed'])
  expect(authenticate).toHaveBeenCalledTimes(1)
})
