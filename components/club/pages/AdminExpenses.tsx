'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, EXPENSE_NAMES, api, post, type Expense, type ExpenseCategory } from '@/lib/club/api'
import { addDays, todayIso } from '@/lib/club/time'
import { money } from '@/lib/club/chartTheme'

const CATEGORIES = Object.keys(EXPENSE_NAMES) as ExpenseCategory[]

const monthName = (iso: string) =>
  new Date(`${iso.slice(0, 7)}-01T12:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayName = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/**
 * What the club spends, so the Overview can show profit. Add an expense once,
 * or for several months in a row (rent, salaries). Listed by month, newest
 * first, with each month's total.
 */
export function AdminExpenses() {
  const queries = useQueryClient()
  const today = todayIso()
  const from = addDays(today, -365)
  const to = addDays(today, 366)
  const list = useQuery({ queryKey: ['expenses', from, to], queryFn: () => api<Expense[]>(`/admin/expenses?from=${from}&to=${to}`) })

  const [spentOn, setSpentOn] = useState(today)
  const [category, setCategory] = useState<ExpenseCategory>('RENT')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [months, setMonths] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['expenses'] })
    queries.invalidateQueries({ queryKey: ['business'] })
  }
  const add = useMutation({
    mutationFn: () => post<Expense[]>('/admin/expenses', { spentOn, category, amount: Number(amount), note, months }),
    onSuccess: () => {
      setAmount('')
      setNote('')
      setMonths(1)
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save. Please try again.'),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const n = Number(amount)
    if (!Number.isInteger(n) || n < 1) return setError('Enter the amount in rupees, for example 18500.')
    if (!spentOn) return setError('Pick the date.')
    add.mutate()
  }

  // Newest month first, each with its total.
  const groups = new Map<string, Expense[]>()
  for (const e of list.data ?? []) {
    const key = e.spentOn.slice(0, 7)
    groups.set(key, [...(groups.get(key) ?? []), e])
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Expenses</h1>
      <p className="mt-1 text-sm text-mist/55">What the club spends. The Overview uses these to show profit.</p>

      <div className="mt-6 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border border-white/10 bg-[#120c25] p-5 lg:sticky lg:top-8">
          <p className="font-display font-bold">Add an expense</p>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">What for</span>
            <select className="club-field club-select mt-2 w-full" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{EXPENSE_NAMES[c]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Amount</span>
            <div className="club-field mt-2 flex items-center gap-2 py-0 focus-within:border-lime">
              <span className="text-mist/60">₹</span>
              <input
                className="w-full min-w-0 appearance-none border-0 bg-transparent p-0 py-3.5 text-cream caret-lime outline-none placeholder:text-mist/35"
                inputMode="numeric"
                placeholder="18500"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 8))}
              />
            </div>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Date</span>
            <input type="date" className="club-field mt-2 w-full" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Note <span className="font-normal text-mist/45">(optional)</span></span>
            <input className="club-field mt-2 w-full" maxLength={200} placeholder="December electricity bill" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-mist/70">Repeat</span>
            <select className="club-field club-select mt-2 w-full" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              <option value={1}>Just this once</option>
              {[3, 6, 12].map((m) => <option key={m} value={m}>Every month for {m} months</option>)}
            </select>
          </label>
          {error && <p className="text-sm text-coral" role="alert">{error}</p>}
          <button disabled={add.isPending} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
            {add.isPending ? 'Saving…' : months > 1 ? `Add for ${months} months` : 'Add expense'}
          </button>
        </form>

        <div className="mt-8 lg:mt-0">
          {list.isLoading && <p className="text-mist/50">Loading…</p>}
          {list.data && list.data.length === 0 && (
            <p className="rounded-3xl border border-white/10 bg-[#120c25] p-6 text-mist/60">
              Nothing entered yet. Start with the big ones: rent, salaries and electricity.
            </p>
          )}
          <div className="space-y-6">
            {[...groups.entries()].map(([key, rows]) => (
              <section key={key}>
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display font-bold">{monthName(rows[0].spentOn)}</h2>
                  <span className="text-sm text-mist/60">
                    Total <span className="font-semibold text-cream tabular-nums">{money(rows.reduce((s, r) => s + r.amount, 0))}</span>
                  </span>
                </div>
                <ul className="mt-2 divide-y divide-white/8 rounded-2xl border border-white/10 bg-white/[0.03]">
                  {rows.map((e) => (
                    <li key={e.id} className="flex items-center gap-4 px-4 py-3 text-sm">
                      <span className="w-14 shrink-0 text-mist/55">{dayName(e.spentOn)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-cream">{EXPENSE_NAMES[e.category]}</span>
                        {e.note && <span className="block truncate text-xs text-mist/55">{e.note}</span>}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{money(e.amount)}</span>
                      <button
                        type="button"
                        onClick={() => window.confirm(`Delete ${EXPENSE_NAMES[e.category].toLowerCase()} of ${money(e.amount)}?`) && remove.mutate(e.id)}
                        className="shrink-0 rounded-lg px-2 py-1 text-xs text-mist/50 hover:bg-white/5 hover:text-coral"
                        aria-label={`Delete ${EXPENSE_NAMES[e.category]} ${money(e.amount)} on ${dayName(e.spentOn)}`}
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
      <div className="h-16" />
    </main>
  )
}
