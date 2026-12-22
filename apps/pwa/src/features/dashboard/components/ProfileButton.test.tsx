import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProfileButton } from './ProfileButton'
import { services } from '@/services'
import { ApiError } from '@/services/http'
import { ActiveLedgerProvider } from '@/app/ledger/ActiveLedgerProvider'

const signOut = vi.fn()

vi.mock('@clowk/react', () => ({
  useAuth: () => ({
    user: { name: 'Thadeu Esteves', email: 'thadeu@exemplo.com', avatar_url: null },
    signOut: () => signOut(),
  }),
}))

/**
 * The invite button as it actually ships: inside the profile sheet, inside the
 * bottom sheet, inside the providers. The section on its own already passed, so
 * anything failing here is something the composition does and the piece does
 * not.
 */
describe('ProfileButton', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    signOut.mockClear()
  })

  it('creates an invite from inside the sheet', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })

    render(
      <QueryClientProvider client={client}>
        <ActiveLedgerProvider>
          <ProfileButton name="Thadeu" email="thadeu@exemplo.com" avatarUrl={null} />
        </ActiveLedgerProvider>
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /sua conta/i }))

    const invite = await screen.findByRole('button', { name: /convidar/i })

    fireEvent.click(invite)

    await waitFor(() => {
      expect(screen.getByText(/convite pendente/i)).toBeTruthy()
    })
  })

  async function openMenu() {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })

    render(
      <QueryClientProvider client={client}>
        <ActiveLedgerProvider>
          <ProfileButton name="Thadeu" email="thadeu@exemplo.com" avatarUrl={null} />
        </ActiveLedgerProvider>
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /sua conta/i }))
  }

  async function openDeletion() {
    await openMenu()

    fireEvent.click(await screen.findByRole('button', { name: 'Perfil' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    const confirm = await screen.findByRole('alertdialog')

    return within(confirm).getByRole('button', { name: 'Excluir conta' })
  }

  it('keeps the settings of the device in a sheet of their own', async () => {
    await openMenu()

    expect(screen.queryByText('Aparência')).toBeNull()

    fireEvent.click(await screen.findByRole('button', { name: /^Preferências/ }))

    const sheet = await screen.findByRole('dialog', { name: 'Preferências' })

    expect(within(sheet).getByText('Aparência')).toBeTruthy()
  })

  it('links to the privacy policy, the terms and the help', async () => {
    await openMenu()

    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))

    expect(links).toEqual([
      'https://contagorda.com/privacy/',
      'https://contagorda.com/terms/',
      'https://contagorda.com/support/',
    ])
  })

  it('deletes the account only after the confirmation, and signs out', async () => {
    const remove = vi.spyOn(services.profile, 'remove').mockResolvedValue(undefined)
    const confirm = await openDeletion()

    expect(remove).not.toHaveBeenCalled()

    fireEvent.click(confirm)

    await waitFor(() => expect(signOut).toHaveBeenCalled())
    expect(remove).toHaveBeenCalledTimes(1)
  })

  it('says why the account was not deleted, and stays signed in', async () => {
    vi.spyOn(services.profile, 'remove').mockRejectedValue(new ApiError(502, 'identity_kept', 'Nada foi apagado.'))

    fireEvent.click(await openDeletion())

    expect(await screen.findByText('Nada foi apagado.')).toBeTruthy()
    expect(signOut).not.toHaveBeenCalled()
  })

  it('takes a second try on a deleted account as done', async () => {
    vi.spyOn(services.profile, 'remove').mockRejectedValue(new ApiError(401, 'account_deleted', ''))

    fireEvent.click(await openDeletion())

    await waitFor(() => expect(signOut).toHaveBeenCalled())
  })
})
