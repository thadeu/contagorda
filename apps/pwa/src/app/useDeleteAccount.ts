import { useAuth } from '@clowk/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { disableBiometric } from '@/app/lock/biometric'
import { services } from '@/services'
import { setActiveLedgerId } from '@/services/activeLedger'
import { ApiError } from '@/services/http'

/**
 * Closes the account, and leaves nothing of it on this device.
 *
 * Signing out comes last, because it is what takes the app to the welcome screen.
 */
export function useDeleteAccount() {
  const { signOut } = useAuth()
  const client = useQueryClient()

  return useMutation({
    mutationFn: deleteAccount,

    onSuccess: () => {
      disableBiometric()
      setActiveLedgerId(null)
      client.clear()
      signOut()
    },
  })
}

/** An answer that got lost on the way leaves a second try to be told it is done. */
async function deleteAccount(): Promise<void> {
  try {
    await services.profile.remove()
  } catch (error) {
    if (error instanceof ApiError && error.code === 'account_deleted') return

    throw error
  }
}
