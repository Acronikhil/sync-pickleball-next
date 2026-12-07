'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, patch, post, type EnquiryStatus, type GroupEnquiry, type GroupKind, type GroupPackage } from '@/lib/club/api'
import { dayOf, rupees } from '@/lib/club/time'

const STATUS: { s: EnquiryStatus; label: string; look: string }[] = [
  { s: 'NEW', label: 'New', look: 'bg-lime text-night' },
  { s: 'CONTACTED', label: 'Contacted', look: 'bg-lilac/20 text-lilac' },
  { s: 'QUOTED', label: 'Quoted', look: 'bg-amber-200/15 text-amber-200' },
  { s: 'BOOKED', label: 'Booked', look: 'bg-emerald-400/15 text-emerald-300' },
  { s: 'LOST', label: 'Lost', look: 'bg-white/10 text-mist/60' },
]
const KIND_NAMES: Record<GroupKind, string> = { CORPORATE: 'Team outing', PARTY: 'Party', OTHER: 'Other' }
const TIME_NAMES = { MORNING: 'morning', AFTERNOON: 'afternoon', EVENING: 'evening', FLEXIBLE: 'flexible on time' }

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

/** Team outings and parties: the enquiries coming in, followed from new to booked, and the packages on the public page. */
export function AdminGroups() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['group-enquiries'], queryFn: () => api<GroupEnquiry[]>('/admin/group-enquiries'), refetchInterval: 60_000 })
  const [tab, setTab] = useState<EnquiryStatus | 'ALL'>('ALL')
  const change = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status?: EnquiryStatus; adminNote?: string } }) => patch(`/admin/group-enquiries/${id}`, body),
    onSuccess: () => {
      queries.invalidateQueries({ queryKey: ['group-enquiries'] })
      queries.invalidateQueries({ queryKey: ['pulse'] })
    },
  })
  const all = list.data ?? []
  const shown = tab === 'ALL' ? all.filter((e) => e.status !== 'LOST' && e.status !== 'BOOKED') : all.filter((e) => e.status === tab)
  const count = (s: EnquiryStatus) => all.filter((e) => e.status === s).length

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Group bookings</h1>
          <p className="mt-1 text-sm text-mist/55">Team outings and parties. Enquiries come from the public page and land here.</p>
        </div>
        <a href="/club/groups" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold">See the public page ↗</a>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Show">
        <button type="button" aria-pressed={tab === 'ALL'} onClick={() => setTab('ALL')}
          className={`club-tab rounded-full px-4 py-1.5 text-sm font-semibold ${tab === 'ALL' ? 'bg-cream text-night' : 'bg-white/[0.06] text-mist/70'}`}>Open</button>
        {STATUS.map((st) => (
          <button key={st.s} type="button" aria-pressed={tab === st.s} onClick={() => setTab(st.s)}
            className={`club-tab rounded-full px-4 py-1.5 text-sm font-semibold ${tab === st.s ? 'bg-cream text-night' : 'bg-white/[0.06] text-mist/70'}`}>
            {st.label} {count(st.s) > 0 && <span className="ml-1 tabular-nums opacity-70">{count(st.s)}</span>}
          </button>
        ))}
      </div>

      {list.data && shown.length === 0 && <p className="mt-6 rounded-2xl border border-white/10 p-6 text-mist/55">Nothing here yet. Share the public page with companies and on Instagram.</p>}
      <ul className="club-stagger mt-4 space-y-3">
        {shown.map((e) => <EnquiryCard key={e.id} e={e} busy={change.isPending} onChange={(body) => change.mutate({ id: e.id, body })} />)}
      </ul>

      <Packages />
      <div className="h-16" />
    </main>
  )
}

function EnquiryCard({ e, busy, onChange }: { e: GroupEnquiry; busy: boolean; onChange: (b: { status?: EnquiryStatus; adminNote?: string }) => void }) {
  const [note, setNote] = useState(e.adminNote ?? '')
  const st = STATUS.find((x) => x.s === e.status)!
  const digits = e.phone.replace(/\D/g, '')
  const wa = `https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${e.name.split(' ')[0]}, this is Sync Pickleball about your ${e.packageName ?? KIND_NAMES[e.kind].toLowerCase()} enquiry for ${e.people} people.`)}`
  return (
    <li className={`club-rise rounded-2xl border p-4 ${e.status === 'NEW' ? 'border-lime/40 bg-lime/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${st.look}`}>{st.label}</span>
            <span className="font-display text-lg font-bold">{e.name}</span>
            {e.company && <span className="text-sm text-mist/60">· {e.company}</span>}
          </div>
          <p className="mt-1 text-sm text-cream">
            {e.packageName ?? KIND_NAMES[e.kind]} for <strong>{e.people}</strong> people · {e.date ? dayOf(e.date) : 'any day'}, {TIME_NAMES[e.time]}
          </p>
          {e.notes && <p className="mt-1 text-sm text-mist/70">&ldquo;{e.notes}&rdquo;</p>}
          <p className="mt-1 text-xs text-mist/45">Sent {when(e.createdAt)}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a href={`tel:${e.phone}`} className="rounded-full bg-lime px-3.5 py-1.5 text-sm font-semibold text-night">Call</a>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-500/20 px-3.5 py-1.5 text-sm font-semibold text-emerald-300">WhatsApp</a>
          {e.email && <a href={`mailto:${e.email}`} className="rounded-full border border-white/15 px-3.5 py-1.5 text-sm font-semibold">Email</a>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <select className="club-field club-select w-full py-2 text-sm sm:w-40" value={e.status} disabled={busy} onChange={(ev) => onChange({ status: ev.target.value as EnquiryStatus })} aria-label="Status">
          {STATUS.map((x) => <option key={x.s} value={x.s}>{x.label}</option>)}
        </select>
        <input className="club-field min-w-0 basis-full py-2 text-sm sm:basis-0 sm:flex-1" maxLength={1000} placeholder="Your note: what you quoted, when to call back…" value={note} onChange={(ev) => setNote(ev.target.value)} aria-label="Note" />
        {note !== (e.adminNote ?? '') && (
          <button type="button" disabled={busy} onClick={() => onChange({ adminNote: note })} className="rounded-xl bg-lime px-3 py-2 text-sm font-semibold text-night">Save note</button>
        )}
      </div>
    </li>
  )
}

function Packages() {
  const queries = useQueryClient()
  const list = useQuery({ queryKey: ['admin-group-packages'], queryFn: () => api<GroupPackage[]>('/admin/group-packages') })
  const blank = { name: '', kind: 'CORPORATE' as GroupKind, description: '', includes: '', priceFrom: '', priceUnit: 'PERSON' as 'PERSON' | 'GROUP', minPeople: '8', maxPeople: '30' }
  const [f, setF] = useState(blank)
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-group-packages'] })
    queries.invalidateQueries({ queryKey: ['group-packages'] })
  }
  const body = () => ({
    name: f.name, kind: f.kind, description: f.description, includes: f.includes, priceFrom: f.priceFrom ? Number(f.priceFrom) : 0,
    priceUnit: f.priceUnit, minPeople: Number(f.minPeople), maxPeople: Number(f.maxPeople),
  })
  const save = useMutation({
    mutationFn: () => (editing ? patch(`/admin/group-packages/${editing}`, body()) : post('/admin/group-packages', body())),
    onSuccess: () => {
      setF(blank)
      setEditing(null)
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save.'),
  })
  const toggle = useMutation({ mutationFn: (p: GroupPackage) => patch(`/admin/group-packages/${p.id}`, { active: !p.active }), onSuccess: refresh })

  function submit(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    if (!f.name.trim()) return setError('Give the package a name.')
    save.mutate()
  }

  return (
    <section className="mt-12 border-t border-white/10 pt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      <div>
        <h2 className="font-display text-lg font-bold">Packages on the public page</h2>
        <ul className="mt-3 space-y-2">
          {list.data?.map((p) => (
            <li key={p.id} className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${p.active ? 'border-white/10 bg-white/[0.03]' : 'border-white/5 opacity-60'}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-cream">{p.name} <span className="font-normal text-mist/55">· {KIND_NAMES[p.kind]}</span></span>
                <span className="block text-xs text-mist/55">
                  {p.minPeople} to {p.maxPeople} people{p.priceFrom ? ` · from ${rupees(p.priceFrom)} ${p.priceUnit === 'PERSON' ? 'a person' : 'a group'}` : ''} · {p.includes.length} things included
                </span>
              </span>
              <button type="button" onClick={() => {
                setEditing(p.id)
                setF({ name: p.name, kind: p.kind, description: p.description ?? '', includes: p.includes.join('\n'), priceFrom: p.priceFrom ? String(p.priceFrom) : '',
                  priceUnit: p.priceUnit, minPeople: String(p.minPeople), maxPeople: String(p.maxPeople) })
              }} className="text-xs text-mist/60 underline">Edit</button>
              <button type="button" onClick={() => toggle.mutate(p)} className={`rounded-full px-3 py-1 text-xs font-semibold ${p.active ? 'bg-lime/15 text-lime' : 'bg-white/10 text-mist/70'}`}>
                {p.active ? 'Showing' : 'Hidden'}
              </button>
            </li>
          ))}
          {list.data?.length === 0 && <li className="text-sm text-mist/50">No packages yet. The page still takes enquiries.</li>}
        </ul>
      </div>
      <form onSubmit={submit} noValidate className="mt-6 space-y-3 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:mt-0">
        <p className="font-display font-bold">{editing ? 'Edit package' : 'New package'}</p>
        <input className="club-field w-full" maxLength={80} placeholder="Office team night" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Name" />
        <select className="club-field club-select w-full" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as GroupKind })} aria-label="What it's for">
          {(Object.keys(KIND_NAMES) as GroupKind[]).map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}
        </select>
        <input className="club-field w-full" maxLength={600} placeholder="A line about it" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} aria-label="Description" />
        <textarea className="club-field w-full" rows={4} maxLength={1000} placeholder={'What\'s included, one per line:\n2 courts for 2 hours\nA coach\nCafé snacks'} value={f.includes} onChange={(e) => setF({ ...f, includes: e.target.value })} aria-label="Included" />
        <div className="grid grid-cols-2 gap-2">
          <input className="club-field w-full" inputMode="numeric" placeholder="Price from (₹)" value={f.priceFrom} onChange={(e) => setF({ ...f, priceFrom: e.target.value.replace(/\D/g, '').slice(0, 6) })} aria-label="Price from" />
          <select className="club-field club-select w-full" value={f.priceUnit} onChange={(e) => setF({ ...f, priceUnit: e.target.value as 'PERSON' | 'GROUP' })} aria-label="Price per">
            <option value="PERSON">a person</option>
            <option value="GROUP">for the group</option>
          </select>
          <label className="text-xs text-mist/55">Fewest people<input className="club-field mt-1 w-full" inputMode="numeric" placeholder="8" value={f.minPeople} onChange={(e) => setF({ ...f, minPeople: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></label>
          <label className="text-xs text-mist/55">Most people<input className="club-field mt-1 w-full" inputMode="numeric" placeholder="30" value={f.maxPeople} onChange={(e) => setF({ ...f, maxPeople: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></label>
        </div>
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <div className="flex gap-2">
          <button disabled={save.isPending} className="club-press flex-1 rounded-xl bg-lime py-2.5 font-semibold text-night disabled:opacity-50">{save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Add package'}</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setF(blank) }} className="rounded-xl border border-white/15 px-3 text-sm">Cancel</button>}
        </div>
      </form>
    </section>
  )
}
