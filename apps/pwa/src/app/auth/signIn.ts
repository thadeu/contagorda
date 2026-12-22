import { SubdomainResolver, TokenManager } from '@clowk/core'
import { invoke } from '@tauri-apps/api/core'

import { codeChallenge, codeVerifier } from '@/app/auth/pkce'
import { savedSession, sessionWritten } from '@/app/auth/savedSession'
import { PUBLISHABLE_KEY } from '@/clowk'
import { isNative } from '@/lib/native'

/**
 * The address that the native app gives Clowk to come back to. It must be in the
 * allowed redirect URIs of the Clowk instance: without it, Clowk ends on the first
 * allowed address (the site), inside the sign-in sheet, with no error.
 */
const NATIVE_SCHEME = 'contagorda'
const NATIVE_REDIRECT_URI = `${NATIVE_SCHEME}://auth`

/**
 * `leaving`: the page is on its way out, so the screen has nothing more to do.
 * `closed`: the person closed the native sheet and is still on the same screen.
 */
export type SignInResult = 'leaving' | 'closed'

type SignInPage = 'sign-in' | 'sign-up'

/**
 * Sends the browser to Clowk, coming back to the path the user was on rather
 * than always to the root — a deep link stays usable through a login.
 */
export function redirectToSignIn(): Promise<SignInResult> {
  return go('sign-in')
}

export function redirectToSignUp(): Promise<SignInResult> {
  return go('sign-up')
}

async function go(path: SignInPage): Promise<SignInResult> {
  const base = await new SubdomainResolver().resolveUrl()

  if (isNative()) return goNative(`${base}/${path}`)

  const back = `${window.location.origin}${window.location.pathname}`

  window.location.href = `${base}/${path}?redirect_uri=${encodeURIComponent(back)}`

  return 'leaving'
}

/**
 * The native app has no address that Clowk can send a browser back to, so the
 * sign-in happens in the sheet of the system, with PKCE.
 *
 * Trading the code stores the refresh token where ClowkProvider looks for it at
 * boot. The reload is what makes it look: the provider owns its own manager and
 * has no way to be told about a session that started outside it.
 */
async function goNative(page: string): Promise<SignInResult> {
  const verifier = codeVerifier()

  const query = new URLSearchParams({
    redirect_uri: NATIVE_REDIRECT_URI,
    code_challenge: await codeChallenge(verifier),
    code_challenge_method: 'S256',
  })

  const answer = await invoke<string | null>('auth_native', {
    url: `${page}?${query}`,
    scheme: NATIVE_SCHEME,
  })

  if (!answer) return 'closed'

  await new TokenManager({ publishableKey: PUBLISHABLE_KEY, storage: savedSession() }).exchangeCode({
    code: codeOf(answer),
    codeVerifier: verifier,
    redirectUri: NATIVE_REDIRECT_URI,
  })

  await sessionWritten()

  window.location.reload()

  return 'leaving'
}

function codeOf(answer: string): string {
  const query = new URL(answer).searchParams
  const error = query.get('error')

  if (error) throw new Error(`Clowk refused the sign-in: ${query.get('error_description') ?? error}`)

  const code = query.get('code')

  if (!code) throw new Error('Clowk gave no code')

  return code
}
