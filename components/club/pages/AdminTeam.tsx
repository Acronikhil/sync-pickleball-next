'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api, patch, post, type Area, type Team, type TeamPerson } from '@/lib/club/api'
import { useAuth } from '@/lib/club/auth'

const AREA_NAMES: Record<Area, string> = { DESK: 'Front desk', KITCHEN: 'Kitchen' }

const seen = (iso: string | null) =>
  iso ? `Last in ${new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}` : 'Not signed in yet'

function AreaPicks({ value, onChange }: { value: Area[]; onChange: (v: Area[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(AREA_NAMES) as Area[]).map((a) => {
        const on = value.includes(a)
        return (
          <button key={a} type="button" aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== a) : [...value, a])}
            className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? 'border-lime bg-lime/15 text-lime' : 'border-white/15 text-mist/65'}`}>
            {on ? '✓ ' : ''}{AREA_NAMES[a]}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The club's team: who can open the front desk, the kitchen and the admin.
 * Invite someone by the Gmail address they sign in with; the access is theirs
 * the next time they sign in. Taking access away signs them out at once.
 */
export function AdminTeam() {
  const { me } = useAuth()
  const queries = useQueryClient()
  const team = useQuery({ queryKey: ['team'], queryFn: () => api<Team>('/admin/staff') })
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'STAFF' | 'ADMIN'>('STAFF')
  const [areas, setAreas] = useState<Area[]>(['DESK', 'KITCHEN'])
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  const refresh = () => queries.invalidateQueries({ queryKey: ['team'] })
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
  const invite = useMutation({
    mutationFn: () => post('/admin/staff/invites', { email, role, areas: role === 'STAFF' ? areas : undefined }),
    onSuccess: () => {
      setNote(`Invited ${email.trim()}. Send them the sign-in link below; they get access when they sign in with that Google account.`)
      setEmail('')
      refresh()
    },
    onError: fail,
  })
  const revoke = useMutation({ mutationFn: (id: string) => post(`/admin/staff/invites/${id}/revoke`), onSuccess: refresh, onError: fail })
  const change = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { role?: string; areas?: Area[] } }) => patch(`/admin/staff/${id}`, body),
    onSuccess: refresh,
    onError: fail,
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNote(null)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError('Enter the Gmail address they sign in with.')
    if (role === 'STAFF' && areas.length === 0) return setError('Pick where they work: the front desk, the kitchen, or both.')
    invite.mutate()
  }

  const signInLink = `${origin}/club/`

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Team</h1>
      <p className="mt-1 text-sm text-mist/55">Who can open the front desk, the kitchen and the admin. Everyone else is a member.</p>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <section className="space-y-3">
          {team.isLoading && <p className="text-mist/50">Loading…</p>}
          {team.data?.people.map((p) => (
            <PersonRow key={p.id} p={p} self={p.id === me?.id} busy={change.isPending}
              onChange={(body) => change.mutate({ id: p.id, body })} />
          ))}

          {team.data && team.data.invites.length > 0 && (
            <>
              <h2 className="pt-4 font-display font-bold">Invited, not signed in yet</h2>
              {team.data.invites.map((i) => (
                <div key={i.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-white/15 px-4 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-cream">{i.email}</span>
                    <span className="block text-xs text-mist/55">
                      {i.role === 'ADMIN' ? 'Admin' : `Staff: ${i.areas.map((a) => AREA_NAMES[a]).join(' and ')}`}
                      {i.invitedBy ? ` · invited by ${i.invitedBy}` : ''}
                    </span>
                  </span>
                  <button type="button" onClick={() => window.confirm(`Cancel the invite for ${i.email}?`) && revoke.mutate(i.id)}
                    className="shrink-0 text-xs text-mist/50 hover:text-coral">Cancel invite</button>
                </div>
              ))}
            </>
          )}
        </section>

        <form onSubmit={submit} noValidate className="mt-8 space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:sticky lg:top-8 lg:mt-0">
          <p className="font-display font-bold">Invite someone</p>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Their Gmail address</span>
            <input className="club-field mt-2 w-full" type="email" inputMode="email" autoComplete="off" placeholder="name@gmail.com"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <div>
            <span className="text-sm font-semibold text-mist/70">As</span>
            <div className="mt-2 flex rounded-xl border border-white/10 p-1" role="group" aria-label="Role">
              {(['STAFF', 'ADMIN'] as const).map((r) => (
                <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r}
                  className={`flex-1 rounded-lg py-1.5 text-sm font-semibold ${role === r ? 'bg-cream text-night' : 'text-mist/65'}`}>
                  {r === 'STAFF' ? 'Staff' : 'Admin'}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-mist/50">{role === 'ADMIN' ? 'Admins see everything, money included.' : 'Staff see only the screens for where they work.'}</p>
          </div>
          {role === 'STAFF' && (
            <div>
              <span className="text-sm font-semibold text-mist/70">Works at</span>
              <div className="mt-2"><AreaPicks value={areas} onChange={setAreas} /></div>
            </div>
          )}
          {error && <p className="text-sm text-coral" role="alert">{error}</p>}
          {note && <p className="text-sm text-lime" role="status">{note}</p>}
          <button disabled={invite.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
            {invite.isPending ? 'Inviting…' : 'Invite'}
          </button>
          <div className="rounded-2xl bg-white/[0.04] p-3 text-xs text-mist/60">
            <p>Send them this link to sign in:</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-night/60 px-2 py-1.5 text-cream">{signInLink}</code>
              <button type="button" onClick={() => navigator.clipboard?.writeText(signInLink)} className="shrink-0 rounded-lg border border-white/15 px-2 py-1.5 font-semibold text-cream">
                Copy
              </button>
            </div>
          </div>
        </form>
      </div>
      <div className="h-16" />
    </main>
  )
}

function PersonRow({ p, self, busy, onChange }: { p: TeamPerson; self: boolean; busy: boolean; onChange: (body: { role?: string; areas?: Area[] }) => void }) {
  const [editing, setEditing] = useState(false)
  const [areas, setAreas] = useState<Area[]>(p.areas)
  const locked = p.owner || self
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lilac/20 font-display font-bold text-lilac">
          {(p.name ?? p.email ?? '?').trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-cream">
            {p.name ?? p.email} {self && <span className="text-mist/50">(you)</span>}
          </span>
          <span className="block truncate text-xs text-mist/55">
            {p.role === 'ADMIN' ? (p.owner ? 'Owner, admin' : 'Admin') : `Staff: ${p.areas.map((a) => AREA_NAMES[a]).join(' and ')}`}
            {p.email && p.name ? ` · ${p.email}` : ''} · {seen(p.lastSeenAt)}
          </span>
        </span>
        {!locked && !editing && (
          <button type="button" onClick={() => setEditing(true)} className="shrink-0 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold">
            Change
          </button>
        )}
        {p.owner && <span className="shrink-0 text-xs text-mist/45" title="Set on the server">Owner</span>}
      </div>
      {editing && (
        <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
          {p.role === 'STAFF' && (
            <div className="flex flex-wrap items-center gap-3">
              <AreaPicks value={areas} onChange={setAreas} />
              <button type="button" disabled={busy || areas.length === 0}
                onClick={() => {
                  onChange({ areas })
                  setEditing(false)
                }}
                className="rounded-lg bg-lime px-3 py-1.5 text-xs font-semibold text-night disabled:opacity-50">
                Save
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2 text-xs">
            {p.role === 'STAFF' ? (
              <button type="button" disabled={busy} onClick={() => window.confirm(`Make ${p.name ?? p.email} an admin? Admins see everything, money included.`) && onChange({ role: 'ADMIN' })}
                className="rounded-lg border border-white/15 px-3 py-1.5 font-semibold">Make admin</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => onChange({ role: 'STAFF', areas: ['DESK', 'KITCHEN'] })}
                className="rounded-lg border border-white/15 px-3 py-1.5 font-semibold">Make staff instead</button>
            )}
            <button type="button" disabled={busy}
              onClick={() => window.confirm(`Take away ${p.name ?? p.email}'s access? They're signed out now and become a member.`) && onChange({ role: 'PLAYER' })}
              className="rounded-lg border border-coral/40 px-3 py-1.5 font-semibold text-coral">Remove access</button>
            <button type="button" onClick={() => setEditing(false)} className="px-2 text-mist/55">Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
