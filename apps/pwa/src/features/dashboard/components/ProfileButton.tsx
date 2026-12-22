import { useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '@clowk/react'
import { useDeleteAccount } from '@/app/useDeleteAccount'
import { useGreeting, useUpdateProfile } from '@/app/useGreeting'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { BottomSheet } from '@/ui/BottomSheet'
import { ConfirmSheet } from '@/ui/ConfirmSheet'
import { ChevronRightIcon, SettingsIcon, SignOutIcon } from '@/ui/icons'
import { isNative } from '@/lib/native'
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '@/lib/site'
import { ApiError } from '@/services/http'
import { LedgerSection } from '@/features/ledgers/components/LedgerSection'
import { ThemeSwitch } from '@/ui/ThemeSwitch'
import { BiometricSwitch } from '@/ui/BiometricSwitch'
import { HapticsSwitch } from '@/ui/HapticsSwitch'

interface ProfileButtonProps {
  name: string
  email: string
  avatarUrl: string | null
}

/**
 * The avatar is the way to everything about you.
 *
 * Once sign-in is required there has to be a sign-out, and the face in the
 * corner is where people already look for it — burying it in a settings screen
 * that does not otherwise exist would be inventing a screen to hold one button.
 */
export function ProfileButton({ name, email, avatarUrl }: ProfileButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Sua conta"
        aria-haspopup="dialog"
        className="rounded-full"
      >
        <Avatar name={name} url={avatarUrl} />
      </button>

      {open && (
        <ProfileSheet
          name={name || 'Sua conta'}
          email={email}
          avatarUrl={avatarUrl}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

interface ProfileSheetProps {
  name: string
  email: string
  avatarUrl?: string | null
  onClose: () => void
}

/**
 * A menu, not a form.
 *
 * It used to open straight onto the name field with sign-out beside it, which
 * put an edit box and the way out of the app on the same plane. This lists what
 * there is — you, this device, the people in this space, and leaving — and each row opens
 * where it belongs.
 *
 * Sign-out sits alone under a divider. It is the only row that ends the session,
 * and the gap is the whole warning it needs.
 *
 * The name and the address moved out of the heading and into the row that owns
 * them. Here they were a caption on a menu — read once and never again, taking
 * the top of the panel to say something nobody opened it to learn. In the
 * profile sheet the same two things are the subject, and one of them is
 * editable, which is a better reason to be on screen than decoration.
 */
export function ProfileSheet({ name, email, avatarUrl = null, onClose }: ProfileSheetProps) {
  const { signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  const [adjusting, setAdjusting] = useState(false)

  return (
    <>
      <BottomSheet title="Conta" showTitle={false} onClose={onClose}>
        <MenuRow onClick={() => setEditing(true)}>
          <span className="text-[0.9375rem] font-medium text-ink">Perfil</span>
          <ChevronRightIcon className="size-4 shrink-0 text-muted" />
        </MenuRow>

        <MenuRow onClick={() => setAdjusting(true)}>
          <span className="min-w-0">
            <span className="block text-[0.9375rem] font-medium text-ink">Preferências</span>

            <span className="flex items-center gap-1.5 pt-0.5 text-xs text-muted">
              <SettingsIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{preferencesHint()}</span>
            </span>
          </span>

          <ChevronRightIcon className="size-4 shrink-0 text-muted" />
        </MenuRow>

        <LedgerSection />

        <hr className="my-2 border-line opacity-30" />

        <MenuRow onClick={signOut}>
          <span className="text-[0.9375rem] font-medium text-out">Sair</span>
          <SignOutIcon className="size-4 shrink-0 text-out" />
        </MenuRow>

        <SiteLinks />
      </BottomSheet>

      {editing && (
        <ProfileFormSheet
          name={name}
          email={email}
          avatarUrl={avatarUrl}
          onClose={() => setEditing(false)}
        />
      )}

      {adjusting && <PreferencesSheet userName={name} onClose={() => setAdjusting(false)} />}
    </>
  )
}

/**
 * What the app owes in writing, and where to ask for help.
 *
 * Small and last: nobody opens this menu for them, and the App Store wants them
 * to be easy to find by somebody who does.
 */
function SiteLinks() {
  return (
    <nav aria-label="Sobre o Conta Gorda" className="flex justify-center gap-1 pt-1">
      <SiteLink href={PRIVACY_URL}>Privacidade</SiteLink>
      <SiteLink href={TERMS_URL}>Termos</SiteLink>
      <SiteLink href={SUPPORT_URL}>Ajuda</SiteLink>
    </nav>
  )
}

function SiteLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center px-3 text-xs text-muted"
    >
      {children}
    </a>
  )
}

/** Names only what the sheet will really show: a browser has no vibration to set. */
function preferencesHint(): string {
  return isNative() ? 'Biometria, vibração e mais' : 'Aparência, biometria e mais'
}

/**
 * How the app behaves on this device.
 *
 * Every row here belongs to the phone and not to the account, which is why they
 * sit together and apart from the profile. The menu above only names places to
 * go, so a new setting makes this sheet longer and never the menu. A row that
 * the device can not offer hides itself.
 */
function PreferencesSheet({ userName, onClose }: { userName: string; onClose: () => void }) {
  return (
    <BottomSheet title="Preferências" onClose={onClose}>
      <div className="flex min-h-13 items-center justify-between gap-3 px-4">
        <span className="text-[0.9375rem] font-medium text-ink">Aparência</span>

        <ThemeSwitch />
      </div>

      <BiometricSwitch userName={userName} />

      <HapticsSwitch />
    </BottomSheet>
  )
}

/**
 * The one thing about yourself this app holds, and the way to delete it all.
 *
 * The face and the address sit above the field as a heading rather than as rows
 * of their own: they come from the account that signed you in, and only the name
 * below them is ours to change. Showing them as a header says that without
 * needing a sentence to explain it.
 */
function ProfileFormSheet({
  name,
  email,
  avatarUrl,
  onClose,
}: {
  name: string
  email: string
  avatarUrl: string | null
  onClose: () => void
}) {
  const { name: currentName } = useGreeting()
  const update = useUpdateProfile()
  const [draft, setDraft] = useState(currentName)

  const trimmed = draft.trim()
  const unchanged = trimmed === currentName.trim()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (trimmed === '' || unchanged) {
      return
    }

    update.mutate(trimmed, { onSuccess: onClose })
  }

  return (
    <BottomSheet
      title="Perfil"
      onClose={onClose}
      actions={
        <span className="rounded-full bg-gradient-to-br from-[#f0475f] via-[#b06cf5] to-[#4fb0f7] p-[2px]">
          <span className="block rounded-full bg-overlay p-[2px]">
            <Avatar name={name} url={avatarUrl} />
          </span>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-2 px-4">
        <label className="block rounded-control bg-sunken px-4 py-3">
          <span className="block pb-0.5 text-xs text-muted">Nome</span>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Como quer ser chamado"
            className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
          />
        </label>

        {/* Shown and not editable, because it is the one field here that is not
            ours. It identifies the account that signed you in, and an app that
            offered to change it would be promising something it cannot do —
            better to show where the address came from than to hide it and leave
            someone wondering which account they are in. */}
        <label className="block rounded-control bg-sunken px-4 py-3 opacity-60">
          <span className="block pb-0.5 text-xs text-muted">E-mail</span>
          <input
            value={email}
            disabled
            readOnly
            className="w-full bg-transparent text-base text-ink outline-none"
          />
        </label>

        <Button
          type="submit"
          className="w-full"
          disabled={update.isPending || unchanged || trimmed === ''}
        >
          {update.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
      </form>

      <DeleteAccount />
    </BottomSheet>
  )
}

/**
 * The way out for good.
 *
 * It lives one level below sign-out, inside the profile, so that nobody lands on
 * it on the way to leaving the app for the day. The App Store asks for it to be
 * in the app, and to delete rather than to send somebody to a form.
 */
function DeleteAccount() {
  const [confirming, setConfirming] = useState(false)
  const remove = useDeleteAccount()

  return (
    <div className="grid gap-1 px-4 pt-2">
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-12 w-full text-sm font-semibold text-out"
      >
        Excluir conta
      </button>

      {remove.isError && (
        <p role="alert" className="text-center text-xs text-out">
          {remove.error instanceof ApiError
            ? remove.error.message
            : 'Não deu para excluir a conta. Verifique a internet e tente de novo.'}
        </p>
      )}

      {confirming && (
        <ConfirmSheet
          danger
          title="Excluir sua conta?"
          message="Seu acesso e os espaços que são só seus, com todos os lançamentos, são apagados para sempre. Espaços com outras pessoas continuam com elas."
          confirmLabel={remove.isPending ? 'Excluindo…' : 'Excluir conta'}
          pending={remove.isPending}
          onClose={() => setConfirming(false)}
          onConfirm={() => remove.mutate(undefined, { onError: () => setConfirming(false) })}
        />
      )}
    </div>
  )
}

function MenuRow({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left"
    >
      {children}
    </button>
  )
}
