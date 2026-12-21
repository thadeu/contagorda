import { afterEach, expect, test, vi } from 'vitest'

import { inviteUrl } from '@/features/ledgers/hooks'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('the PWA shares its own address', () => {
  vi.stubGlobal('location', new URL('https://app.test/profile'))

  expect(inviteUrl('abc')).toBe('https://app.test/invite/abc')
})

test.each(['tauri://localhost/', 'http://tauri.localhost/'])('the native app shares the PWA: %s', (address) => {
  vi.stubGlobal('location', { origin: 'null', protocol: new URL(address).protocol, hostname: new URL(address).hostname })
  vi.stubEnv('VITE_APP_URL', '')

  expect(inviteUrl('abc')).toBe('https://app.contagorda.com/invite/abc')
})
