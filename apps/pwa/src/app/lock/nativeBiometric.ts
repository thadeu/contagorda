import { authenticate, checkStatus } from '@tauri-apps/plugin-biometric'

/**
 * Face ID and Touch ID in the native app, asked for by the system itself.
 *
 * The browser version goes through a passkey, and Safari puts a sheet of its own
 * in front of the face every time. Here there is no passkey and no sheet. After a
 * face that fails, iOS offers the passcode of the phone.
 */

/** The phone has no lock at all, so there is nothing to ask for. */
const NOTHING_TO_ASK = ['passcodeNotSet', 'biometryNotAvailable', 'biometryNotEnrolled']

export async function isNativeBiometricAvailable(): Promise<boolean> {
  return (await checkStatus()).isAvailable
}

let asking: Promise<'passed' | 'refused' | 'unavailable'> | null = null

/** Two callers at the same time share one prompt. */
export function askNativeBiometric(reason: string): Promise<'passed' | 'refused' | 'unavailable'> {
  asking ??= ask(reason).finally(() => {
    asking = null
  })

  return asking
}

async function ask(reason: string): Promise<'passed' | 'refused' | 'unavailable'> {
  try {
    await authenticate(reason, {
      allowDeviceCredential: true,
      fallbackTitle: 'Usar código',
      cancelTitle: 'Cancelar',
    })

    return 'passed'
  } catch (error) {
    const code = (error as { code?: string } | null)?.code ?? ''

    console.warn('[biometric] the system did not pass', error)

    // Anything else holds the door. The locked screen can ask again or sign out,
    // so nobody is stuck behind it.
    return NOTHING_TO_ASK.includes(code) ? 'unavailable' : 'refused'
  }
}
