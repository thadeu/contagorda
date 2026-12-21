import { TokenManager } from '@clowk/core'
import { invoke } from '@tauri-apps/api/core'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { codeChallenge } from '@/app/auth/pkce'
import { redirectToSignIn, redirectToSignUp } from '@/app/auth/signIn'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))

vi.mock('@clowk/core', async (original) => ({
  ...(await original<typeof import('@clowk/core')>()),
  SubdomainResolver: class {
    resolveUrl = async () => 'https://stub.clowk.dev'
  },
}))

const reload = vi.fn()
const exchangeCode = vi.spyOn(TokenManager.prototype, 'exchangeCode')

beforeEach(() => {
  vi.stubGlobal('location', { origin: 'https://app.test', pathname: '/invite/abc', href: '', reload })
  exchangeCode.mockResolvedValue('access')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

function insideTheApp(answer: string | null) {
  Object.assign(window, { __TAURI_INTERNALS__: {} })
  vi.mocked(invoke).mockResolvedValue(answer)
}

function openedUrl(): URL {
  const args = vi.mocked(invoke).mock.calls[0][1] as { url: string }

  return new URL(args.url)
}

test('the browser goes to Clowk and comes back to the same path', async () => {
  expect(await redirectToSignIn()).toBe('leaving')

  expect(window.location.href).toBe(
    'https://stub.clowk.dev/sign-in?redirect_uri=https%3A%2F%2Fapp.test%2Finvite%2Fabc',
  )
  expect(invoke).not.toHaveBeenCalled()
})

test('the app trades the code with the verifier of the challenge it sent', async () => {
  insideTheApp('contagorda://auth?code=clk_1')

  expect(await redirectToSignUp()).toBe('leaving')

  const url = openedUrl()
  const exchange = exchangeCode.mock.calls[0][0]

  expect(url.pathname).toBe('/sign-up')
  expect(url.searchParams.get('redirect_uri')).toBe('contagorda://auth')
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  expect(url.searchParams.get('code_challenge')).toBe(await codeChallenge(exchange.codeVerifier))
  expect(exchange).toMatchObject({ code: 'clk_1', redirectUri: 'contagorda://auth' })
  expect(reload).toHaveBeenCalledOnce()
})

test('a closed sheet trades nothing and stays on the page', async () => {
  insideTheApp(null)

  expect(await redirectToSignIn()).toBe('closed')
  expect(exchangeCode).not.toHaveBeenCalled()
  expect(reload).not.toHaveBeenCalled()
})

test.each(['contagorda://auth?error=access_denied', 'contagorda://auth'])(
  'an answer with no code is an error: %s',
  async (answer) => {
    insideTheApp(answer)

    await expect(redirectToSignIn()).rejects.toThrow('Clowk')
    expect(reload).not.toHaveBeenCalled()
  },
)

test('the challenge is the one of RFC 7636', async () => {
  expect(await codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
    'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
  )
})
