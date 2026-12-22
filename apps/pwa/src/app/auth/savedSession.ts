import { REFRESH_TOKEN_KEY, type TokenStorage } from '@clowk/core'
import { invoke } from '@tauri-apps/api/core'

import { isNative } from '@/lib/native'

const INSTALLED = 'contagorda:installed'

/**
 * Where the sign-in is kept between two launches.
 *
 * A browser has only `localStorage`, and that is what Clowk uses by default. The
 * native app has the Keychain, which is encrypted by the system and stays out of
 * the backups of the phone.
 *
 * Clowk reads its storage without waiting and the Keychain only answers later, so
 * the value is read once, before the first render, and kept in memory. Every
 * change goes to both.
 */
let storage: TokenStorage | undefined

/** The changes on their way to the Keychain, one after the other. */
let writing: Promise<void> = Promise.resolve()

/** `undefined` lets Clowk use its default. */
export function savedSession(): TokenStorage | undefined {
  return storage
}

/** Resolves when the Keychain has every change. Await it before a reload. */
export function sessionWritten(): Promise<void> {
  return writing
}

/** Called once, before anything renders. */
export async function openSavedSession(): Promise<void> {
  if (!isNative()) return

  try {
    storage = keychain(await readKeychain())
  } catch (error) {
    // No Keychain on this platform, or one that does not answer. A session in
    // localStorage is better than a sign-in at every launch.
    console.warn('[session] the Keychain is not available; using localStorage', error)

    storage = undefined
  }
}

async function readKeychain(): Promise<string | null> {
  const kept = await invoke<string | null>('keychain_get', { key: REFRESH_TOKEN_KEY })

  const isFirstLaunch = localStorage.getItem(INSTALLED) === null
  const old = localStorage.getItem(REFRESH_TOKEN_KEY)

  // Versions before the Keychain kept the session here. It moves, and the copy
  // goes away only after the Keychain has it.
  if (old !== null) {
    await invoke('keychain_set', { key: REFRESH_TOKEN_KEY, value: old })

    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.setItem(INSTALLED, '1')

    return old
  }

  localStorage.setItem(INSTALLED, '1')

  // iOS keeps the Keychain of an app that was deleted. Somebody who installs it
  // again expects to start signed out, and so does the next owner of the phone.
  if (isFirstLaunch && kept !== null) {
    await invoke('keychain_remove', { key: REFRESH_TOKEN_KEY })

    return null
  }

  return kept
}

function keychain(initial: string | null): TokenStorage {
  const values = new Map<string, string>()

  if (initial !== null) values.set(REFRESH_TOKEN_KEY, initial)

  return {
    get: (key) => values.get(key) ?? null,

    set: (key, value) => {
      values.set(key, value)
      write('keychain_set', { key, value })
    },

    remove: (key) => {
      values.delete(key)
      write('keychain_remove', { key })
    },
  }
}

function write(command: string, args: Record<string, string>) {
  writing = writing
    .then(() => invoke<void>(command, args))
    .catch((error) => console.warn(`[session] ${command} failed`, error))
}
