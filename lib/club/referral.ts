/**
 * Invite links look like syncpickleball.com/join?ref=ABC123. The code is kept
 * until the new player finishes signing up, then sent with their profile.
 */
const KEY = 'sync_invite_code'

/** Picks up ?ref=CODE on any page and keeps it. */
export function captureInviteLink() {
  const ref = new URLSearchParams(window.location.search).get('ref')
  if (ref && /^[A-Za-z0-9]{4,12}$/.test(ref)) localStorage.setItem(KEY, ref.toUpperCase())
}

export const savedInviteCode = () => (typeof window === 'undefined' ? '' : localStorage.getItem(KEY) ?? '')
export const forgetInviteCode = () => localStorage.removeItem(KEY)

export const inviteLink = (code: string) => `${window.location.origin}/join/?ref=${code}`
