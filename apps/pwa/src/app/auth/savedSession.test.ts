import { invoke } from '@tauri-apps/api/core'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))

const KEY = 'clowk_refresh_token'
const INSTALLED = 'contagorda:installed'

let keychain: Map<string, string>

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()

  keychain = new Map()

  vi.mocked(invoke).mockImplementation(async (command, args) => {
    const { key, value } = args as { key: string; value: string }

    if (command === 'keychain_get') return keychain.get(key) ?? null

    if (command === 'keychain_set') keychain.set(key, value)

    if (command === 'keychain_remove') keychain.delete(key)

    return undefined
  })

  Object.assign(window, { __TAURI_INTERNALS__: {} })
})

afterEach(() => {
  vi.clearAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

async function open() {
  const session = await import('@/app/auth/savedSession')

  await session.openSavedSession()

  return session
}

test('a browser keeps the default of Clowk', async () => {
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')

  expect((await open()).savedSession()).toBeUndefined()
  expect(invoke).not.toHaveBeenCalled()
})

test('the app starts with what the Keychain has', async () => {
  localStorage.setItem(INSTALLED, '1')
  keychain.set(KEY, 'saved')

  expect((await open()).savedSession()?.get(KEY)).toBe('saved')
})

test('a session of an older version moves to the Keychain', async () => {
  localStorage.setItem(KEY, 'old')

  expect((await open()).savedSession()?.get(KEY)).toBe('old')
  expect(keychain.get(KEY)).toBe('old')
  expect(localStorage.getItem(KEY)).toBeNull()
})

test('an app installed again starts signed out', async () => {
  keychain.set(KEY, 'from the app that was deleted')

  expect((await open()).savedSession()?.get(KEY)).toBeNull()
  expect(keychain.has(KEY)).toBe(false)
})

test('changes reach the Keychain in order', async () => {
  const session = await open()

  session.savedSession()?.set(KEY, 'one')
  session.savedSession()?.set(KEY, 'two')

  expect(session.savedSession()?.get(KEY)).toBe('two')

  await session.sessionWritten()

  expect(keychain.get(KEY)).toBe('two')

  session.savedSession()?.remove(KEY)

  await session.sessionWritten()

  expect(keychain.has(KEY)).toBe(false)
})

test('without a Keychain the session stays where it was', async () => {
  localStorage.setItem(KEY, 'old')
  vi.mocked(invoke).mockRejectedValue('no Keychain')
  vi.spyOn(console, 'warn').mockImplementation(() => {})

  expect((await open()).savedSession()).toBeUndefined()
  expect(localStorage.getItem(KEY)).toBe('old')
})
