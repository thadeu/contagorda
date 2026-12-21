/**
 * The two halves of a PKCE sign-in (RFC 7636). Clowk gets the challenge, and
 * the code it answers with is worth nothing without the verifier, which never
 * leaves the app. That matters for a custom scheme: another app on the phone
 * can claim `contagorda://` and read the answer.
 */
export function codeVerifier(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)))
}

export async function codeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))

  return base64Url(new Uint8Array(digest))
}

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
