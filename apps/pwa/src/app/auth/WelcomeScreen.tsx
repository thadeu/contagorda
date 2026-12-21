import { useState } from 'react'
import { WelcomeFrame } from '@/app/auth/WelcomeFrame'
import { redirectToSignIn, redirectToSignUp } from '@/app/auth/signIn'

/**
 * The way in.
 *
 * Sending a signed-out visitor straight to Clowk works, but it hands them off
 * to another domain before the app has said what it is — and if anything goes
 * wrong on the way back, an automatic redirect can loop with nowhere to stop.
 * A screen with two buttons puts the decision in their hands and gives a
 * failure somewhere to land.
 */
export function WelcomeScreen() {
  const [going, setGoing] = useState<'in' | 'up' | null>(null)

  const [failed, setFailed] = useState(false)

  /**
   * The buttons stay off while the page leaves. They come back when it does
   * not: the native sheet was closed, or the sign-in broke on the way.
   */
  async function leave(where: 'in' | 'up') {
    setGoing(where)
    setFailed(false)

    try {
      const result = await (where === 'in' ? redirectToSignIn() : redirectToSignUp())

      if (result === 'closed') setGoing(null)
    } catch (error) {
      console.error('[auth] sign-in failed', error)

      setFailed(true)
      setGoing(null)
    }
  }

  return (
    <WelcomeFrame
      actions={
        <>
          {failed && (
            <p role="alert" className="text-center text-[0.8125rem] text-[#d4526d]">
              Não deu para entrar. Tente de novo.
            </p>
          )}

          <button
            type="button"
            onClick={() => void leave('up')}
            disabled={going !== null}
            className="min-h-12 rounded-full bg-brand text-[0.9375rem] font-semibold text-white disabled:opacity-60"
          >
            {going === 'up' ? 'Abrindo…' : 'Começar agora'}
          </button>

          <button
            type="button"
            onClick={() => void leave('in')}
            disabled={going !== null}
            className="min-h-11 rounded-full text-[0.9375rem] font-semibold text-[#d4526d] disabled:opacity-60"
          >
            {going === 'in' ? 'Abrindo…' : 'Já tenho uma conta'}
          </button>
        </>
      }
    />
  )
}
