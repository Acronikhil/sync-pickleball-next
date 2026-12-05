'use client'

import { useState, type FormEvent } from 'react'
import { ApiError, patch, post, type Me } from '@/lib/club/api'
import { forgetInviteCode, savedInviteCode } from '@/lib/club/referral'
import { useAuth } from '@/lib/club/auth'
import { AuthLayout } from '@/components/club/ui'
import { BirthdayFields } from '@/components/club/BirthdayFields'
import { formatPhone, phoneDigits, phoneProblem } from '@/lib/club/phone'

/**
 * Name, mobile number and birthday: needed before booking or ordering.
 * Shown after sign-up, where it can be skipped, and again as "Your details"
 * (with onDone) when the player wants to change them.
 */
export function Welcome({ me, onSkip, onDone }: { me: Me; onSkip?: () => void; onDone?: () => void }) {
  const { setMe, signOut } = useAuth()
  const editing = onDone !== undefined
  const [name, setName] = useState(me.name ?? '')
  const [phone, setPhone] = useState(phoneDigits(me.phone ?? ''))
  // Phone and birthday mistakes show once the player has finished typing (or tries to save).
  const [checkPhone, setCheckPhone] = useState(false)
  const [checkBirthday, setCheckBirthday] = useState(false)
  const [checkName, setCheckName] = useState(false)
  const nameProblem = name.trim().length < 2 ? 'Please enter your name.' : null
  const [birthday, setBirthday] = useState(me.birthday ?? '')
  const [news, setNews] = useState(onDone ? me.marketingConsent : true)
  const [onBoard, setOnBoard] = useState(!me.leaderboardOptOut)
  const [friendCode, setFriendCode] = useState(savedInviteCode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    setCheckName(true)
    setCheckPhone(true)
    setCheckBirthday(true)
    if (nameProblem || phoneProblem(phone) || (!me.birthdayLocked && !birthday)) return
    setBusy(true)
    setError(null)
    try {
      // The friend's code goes first, so a typo can be fixed before moving on.
      if (!editing && friendCode.trim()) {
        await post('/me/referrals', { code: friendCode.trim() }).catch((e) => {
          if (e instanceof ApiError && e.code === 'already_referred') return
          throw e
        })
        forgetInviteCode()
      }
      setMe(await patch<Me>('/me', {
        name,
        phone,
        birthday: me.birthdayLocked ? undefined : birthday,
        marketingConsent: news,
        leaderboardOptOut: !onBoard,
      }))
      onDone?.()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const body = (
    <>
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-lime">{editing ? 'Your details' : 'One last step'}</p>
      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
        {editing ? 'Keep them ' : 'Tell us about '}
        <span className="font-serif text-4xl font-normal italic text-lilac">{editing ? 'up to date' : 'you'}</span>
      </h1>
      <p className="mt-3 text-mist/70">
        {editing
          ? 'The front desk uses your number to find your bookings.'
          : 'Finish your profile, play your first game, and 100 welcome Dinks are yours.'}
      </p>

      {/* Our own messages instead of the browser's popups, which don't match the page. */}
      <form onSubmit={save} noValidate className="mt-10 space-y-5">
        <label className="block">
          <span className="text-sm font-semibold text-mist/70">Your name</span>
          <input
            className={`club-field mt-2 w-full ${checkName && nameProblem ? 'border-coral' : ''}`}
            autoComplete="name"
            onBlur={() => setCheckName(true)}
            aria-invalid={checkName && !!nameProblem}
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            required
          />
          {checkName && nameProblem && <span className="mt-1.5 block text-xs text-coral" role="alert">{nameProblem}</span>}
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-mist/70">Mobile number</span>
          <div
            className={`club-field mt-2 flex items-center gap-3 py-0 pl-4 focus-within:border-lime ${checkPhone && phoneProblem(phone) ? 'border-coral' : ''}`}
          >
            <span className="text-mist/60">+91</span>
            <input
              className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3.5 tracking-wide text-cream caret-lime shadow-none outline-none placeholder:text-mist/35"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="98765 43210"
              value={formatPhone(phone)}
              onChange={(e) => setPhone(phoneDigits(e.target.value))}
              onBlur={() => setCheckPhone(true)}
              aria-invalid={checkPhone && !!phoneProblem(phone)}
              aria-describedby="phone-help"
              required
            />
          </div>
          {checkPhone && phoneProblem(phone) ? (
            <span id="phone-help" className="mt-1.5 block text-xs text-coral" role="alert">{phoneProblem(phone)}</span>
          ) : (
            <span id="phone-help" className="mt-1.5 block text-xs text-mist/50">
              So the front desk can find your bookings and reach you about your games.
            </span>
          )}
        </label>
        <fieldset className="mx-0 min-w-0 border-0 p-0">
          <legend className="p-0 text-sm font-semibold text-mist/70">Birthday</legend>
          <BirthdayFields
            value={birthday}
            onChange={setBirthday}
            disabled={me.birthdayLocked}
            invalid={checkBirthday && !me.birthdayLocked && !birthday}
          />
          {checkBirthday && !me.birthdayLocked && !birthday ? (
            <span className="mt-1.5 block text-xs text-coral" role="alert">Please pick the day, month and year.</span>
          ) : (
            <span className="mt-1.5 block text-xs text-mist/50">
              {me.birthdayLocked
                ? 'Set once and locked. Ask the club if it needs changing.'
                : 'You get a birthday treat every year. It can only be set once, so please check it.'}
            </span>
          )}
        </fieldset>
        {!editing && (
        <label className="block">
          <span className="text-sm font-semibold text-mist/70">Friend's code <span className="font-normal text-mist/45">(if someone invited you)</span></span>
          <input
            className="club-field mt-2 w-full font-display uppercase tracking-[0.2em]"
            value={friendCode}
            onChange={(e) => setFriendCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
            maxLength={12}
            placeholder="ABC123"
            aria-describedby="friend-code-help"
          />
          {friendCode && (
            <span id="friend-code-help" className="mt-1.5 block text-xs text-lime">
              You get 100 extra Dinks after your first game, and so does your friend.
            </span>
          )}
        </label>
        )}
        <label className="flex items-start gap-3 text-sm text-mist/80">
          <input type="checkbox" className="mt-0.5 size-4 accent-[#d8f65a]" checked={news} onChange={(e) => setNews(e.target.checked)} />
          Send me news about events, offers and my birthday treat.
        </label>
        <label className="flex items-start gap-3 text-sm text-mist/80">
          <input type="checkbox" className="mt-0.5 size-4 accent-[#d8f65a]" checked={onBoard} onChange={(e) => setOnBoard(e.target.checked)} />
          Show me on the leaderboard (other players see your first name and initial).
        </label>
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <button
          disabled={busy}
          className="w-full rounded-xl bg-lime py-3.5 font-semibold text-night transition hover:-translate-y-0.5 disabled:opacity-50"
        >
          {busy ? 'Saving…' : editing ? 'Save' : "Let's play"}
        </button>
      </form>
      <div className="mt-4 flex justify-center gap-6 text-sm text-mist/60">
        {editing ? (
          <button type="button" onClick={onDone} className="py-2 underline-offset-4 hover:underline">
            Cancel
          </button>
        ) : (
          <>
            {onSkip && (
              <button type="button" onClick={onSkip} className="py-2 underline-offset-4 hover:underline">
                Skip for now
              </button>
            )}
            <button type="button" onClick={signOut} className="py-2 underline-offset-4 hover:underline">
              Sign out
            </button>
          </>
        )}
      </div>
    </>
  )

  // Signing up: full screen with the venue photo. Editing: a normal page inside the club.
  return editing ? <main className="mx-auto max-w-xl px-5 pt-6 lg:px-10 lg:pt-10">{body}</main> : <AuthLayout>{body}</AuthLayout>
}
