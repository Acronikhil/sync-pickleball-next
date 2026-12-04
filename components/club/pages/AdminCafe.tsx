'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, api, assetUrl, patch, post, put, type CafeSettings, type Diet, type Menu, type MenuItem } from '@/lib/club/api'
import { DietMark } from '@/components/club/DietMark'
import { Select } from '@/components/club/Select'
import { Sheet } from '@/components/club/Sheet'
import { toWebp } from '@/lib/club/photo'
import { rupees } from '@/lib/club/time'

const errorText = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : e instanceof Error ? e.message : fallback)

/** Admin: café hours, categories and items (with photos, prices, diet, tags and switches). */
export function AdminCafe() {
  const queries = useQueryClient()
  const menu = useQuery({ queryKey: ['admin-menu'], queryFn: () => api<Menu>('/admin/cafe/menu') })
  const [editing, setEditing] = useState<MenuItem | 'new' | null>(null)
  const [newCategory, setNewCategory] = useState('')
  const refresh = () => {
    queries.invalidateQueries({ queryKey: ['admin-menu'] })
    queries.invalidateQueries({ queryKey: ['menu'] })
  }
  const addCategory = useMutation({
    mutationFn: () => post('/admin/cafe/categories', { name: newCategory }),
    onSuccess: () => {
      setNewCategory('')
      refresh()
    },
  })
  const changeCategory = useMutation({
    mutationFn: ({ id, body }: { id: string; body: object }) => patch(`/admin/cafe/categories/${id}`, body),
    onSuccess: refresh,
  })
  const quick = useMutation({
    mutationFn: ({ id, body }: { id: string; body: object }) => patch(`/admin/cafe/items/${id}`, body),
    onSuccess: refresh,
  })

  return (
    <main className="mx-auto max-w-5xl px-5 pt-6 lg:px-10 lg:pt-10">
      <h1 className="font-display text-2xl font-extrabold">Café menu</h1>
      <Hours />

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Menu</h2>
          <button onClick={() => setEditing('new')} className="rounded-full bg-lime px-4 py-1.5 text-sm font-semibold text-night">
            + Add an item
          </button>
        </div>
        {menu.isLoading && <p className="mt-3 text-mist/50">Loading…</p>}

        {menu.data?.categories.map((c) => (
          <div key={c.id} className={`mt-5 rounded-3xl border border-white/10 p-4 ${c.active ? '' : 'opacity-60'}`}>
            <div className="flex items-center gap-2">
              <input
                defaultValue={c.name}
                aria-label="Category name"
                onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && changeCategory.mutate({ id: c.id, body: { name: e.target.value.trim() } })}
                className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 font-display text-lg font-bold outline-none hover:border-white/10 focus:border-lime"
              />
              <button
                role="switch"
                aria-checked={c.active}
                onClick={() => changeCategory.mutate({ id: c.id, body: { active: !c.active } })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${c.active ? 'bg-lime/15 text-lime' : 'bg-white/5 text-mist/50'}`}
              >
                {c.active ? 'Shown' : 'Hidden'}
              </button>
            </div>
            <ul className="mt-3 divide-y divide-white/5">
              {c.items.map((i) => (
                <li key={i.id} className={`flex items-center gap-3 py-2.5 ${i.active ? '' : 'opacity-50'}`}>
                  {i.photoUrl ? (
                    <img src={assetUrl(i.photoUrl)} alt="" className="size-12 rounded-lg object-cover" />
                  ) : (
                    <div className="size-12 rounded-lg bg-plum" />
                  )}
                  <button onClick={() => setEditing(i)} className="min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-2 font-semibold">
                      <DietMark diet={i.diet} />
                      <span className="truncate">{i.name}</span>
                    </span>
                    <span className="text-sm text-mist/55">
                      {rupees(i.price)}
                      {i.tags.length > 0 && ` · ${i.tags.join(', ')}`}
                      {!i.active && ' · hidden'}
                    </span>
                  </button>
                  <button
                    role="switch"
                    aria-checked={i.inStock}
                    onClick={() => quick.mutate({ id: i.id, body: { inStock: !i.inStock } })}
                    className={`w-24 shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold ${i.inStock ? 'bg-lime/15 text-lime' : 'bg-coral/15 text-coral'}`}
                  >
                    {i.inStock ? 'In stock' : 'Sold out'}
                  </button>
                </li>
              ))}
              {c.items.length === 0 && <li className="py-2 text-sm text-mist/40">No items yet.</li>}
            </ul>
          </div>
        ))}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (newCategory.trim()) addCategory.mutate()
          }}
          className="mt-5 flex gap-2"
        >
          <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={40} placeholder="New category, e.g. Shakes" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-night/50 px-3 py-2 outline-none focus:border-lime" />
          <button className="rounded-xl border border-lime/60 px-4 font-semibold text-lime">Add category</button>
        </form>
      </section>

      {editing && menu.data && (
        <ItemEditor
          item={editing === 'new' ? null : editing}
          menu={menu.data}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            refresh()
          }}
        />
      )}
    </main>
  )
}

function Hours() {
  const queries = useQueryClient()
  const saved = useQuery({ queryKey: ['cafe-settings'], queryFn: () => api<CafeSettings>('/admin/cafe/settings') })
  const [draft, setDraft] = useState<CafeSettings | null>(null)
  const v = draft ?? saved.data
  const save = useMutation({
    mutationFn: () => put<CafeSettings>('/admin/cafe/settings', { ...v, open: v!.open.slice(0, 5), close: v!.close.slice(0, 5) }),
    onSuccess: () => {
      setDraft(null)
      queries.invalidateQueries({ queryKey: ['cafe-settings'] })
      queries.invalidateQueries({ queryKey: ['menu'] })
      queries.invalidateQueries({ queryKey: ['admin-menu'] })
    },
  })
  if (!v) return null
  const set = (change: Partial<CafeSettings>) => setDraft({ ...v, ...change })
  const field = 'rounded-lg border border-white/10 bg-night/50 px-2 py-1.5 outline-none focus:border-lime'

  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Ordering</h2>
        <button
          role="switch"
          aria-checked={v.acceptingOrders}
          onClick={() => set({ acceptingOrders: !v.acceptingOrders })}
          className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${v.acceptingOrders ? 'bg-lime/15 text-lime' : 'bg-coral/15 text-coral'}`}
        >
          {v.acceptingOrders ? 'Taking orders' : 'Paused'}
        </button>
      </div>
      <p className="mt-1 text-sm text-mist/60">Pause ordering when the kitchen is swamped. Players can still see the menu.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        Open from
        <input type="time" value={v.open.slice(0, 5)} onChange={(e) => set({ open: e.target.value })} className={field} aria-label="Opens" />
        to
        <input type="time" value={v.close.slice(0, 5)} onChange={(e) => set({ close: e.target.value })} className={field} aria-label="Closes" />
        <span className="ml-2">Tables</span>
        <input inputMode="numeric" value={v.tables} onChange={(e) => set({ tables: Number(e.target.value.replace(/\D/g, '') || 0) })} className={`${field} w-16`} aria-label="Number of tables" />
      </div>
      {save.error && <p role="alert" className="mt-3 text-sm text-coral">{errorText(save.error, 'Could not save.')}</p>}
      {draft && (
        <div className="mt-4 flex gap-3">
          <button onClick={() => save.mutate()} disabled={save.isPending} className="rounded-xl bg-lime px-4 py-2 font-semibold text-night">Save</button>
          <button onClick={() => setDraft(null)} className="text-sm text-mist/60">Undo</button>
        </div>
      )}
    </section>
  )
}

function ItemEditor({ item, menu, onClose, onSaved }: { item: MenuItem | null; menu: Menu; onClose: () => void; onSaved: () => void }) {
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? menu.categories[0]?.id ?? '')
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [price, setPrice] = useState(String(item?.price ?? ''))
  const [diet, setDiet] = useState<Diet>(item?.diet ?? 'VEG')
  const [tags, setTags] = useState(item?.tags.join(', ') ?? '')
  const [photo, setPhoto] = useState<{ id: string | null; url: string | null; removed: boolean }>({ id: null, url: item?.photoUrl ?? null, removed: false })
  const [active, setActive] = useState(item?.active ?? true)
  const [uploading, setUploading] = useState<string | null>(null)
  const n = item?.nutrition
  const [macros, setMacros] = useState({
    calories: n?.calories?.toString() ?? '',
    protein: n?.protein?.toString() ?? '',
    carbs: n?.carbs?.toString() ?? '',
    fat: n?.fat?.toString() ?? '',
  })

  async function pick(file: File | undefined) {
    if (!file) return
    setUploading('Uploading…')
    try {
      const blob = await toWebp(file)
      const form = new FormData()
      form.append('file', blob, 'photo.webp')
      const res = await api<{ id: string; url: string }>('/admin/media', { method: 'POST', body: form })
      setPhoto({ id: res.id, url: res.url, removed: false })
      setUploading(null)
    } catch (e) {
      setUploading(errorText(e, 'Upload failed.'))
    }
  }

  const num = (v: string) => (v.trim() === '' ? null : Number(v))
  const save = useMutation({
    mutationFn: () => {
      const body = {
        categoryId,
        name,
        description,
        price: Number(price),
        diet,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        photoId: photo.id ?? undefined,
        removePhoto: photo.removed,
        active,
        nutrition: { calories: num(macros.calories), protein: num(macros.protein), carbs: num(macros.carbs), fat: num(macros.fat) },
      }
      return item ? patch(`/admin/cafe/items/${item.id}`, body) : post('/admin/cafe/items', body)
    },
    onSuccess: onSaved,
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  const field = 'mt-1.5 w-full rounded-xl border border-white/15 bg-night px-3 py-2.5 outline-none transition-colors focus:border-lime'
  const footer = (
    <>
      {save.error && <p role="alert" className="mb-2 text-sm text-coral">{errorText(save.error, 'Could not save.')}</p>}
      <button form="item-form" disabled={save.isPending || uploading === 'Uploading…'} className="club-press w-full rounded-xl bg-lime py-3 font-semibold text-night disabled:opacity-50">
        {save.isPending ? 'Saving…' : item ? 'Save changes' : 'Add to the menu'}
      </button>
    </>
  )

  return (
    <Sheet title={item ? 'Edit item' : 'New item'} backLabel="Back to menu" onClose={onClose} footer={footer}>
      <form id="item-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          {photo.url && !photo.removed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={assetUrl(photo.url)} alt="" className="size-24 rounded-2xl object-cover" />
          ) : (
            <div className="grid size-24 place-items-center rounded-2xl bg-plum text-xs text-mist/40">No photo</div>
          )}
          <div className="space-y-2 text-sm">
            <label className="inline-block cursor-pointer rounded-xl border border-lime/60 px-3 py-2 font-semibold text-lime">
              {photo.url && !photo.removed ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            {photo.url && !photo.removed && (
              <button type="button" onClick={() => setPhoto({ id: null, url: null, removed: true })} className="block text-mist/55 underline">
                Remove photo
              </button>
            )}
            {uploading && <p className="text-xs text-mist/60">{uploading}</p>}
          </div>
        </div>

        <label className="block text-sm">
          <span className="text-mist/70">Name</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
        </label>
        <label className="block text-sm">
          <span className="text-mist/70">Short description</span>
          <input className={field} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={240} placeholder="What's in it, in a few words" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-mist/70">Price (₹)</span>
            <input className={field} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} required />
          </label>
          <div className="text-sm">
            <span className="text-mist/70">Category</span>
            <Select className="mt-1.5" label="Category" value={categoryId} options={menu.categories.map((c) => ({ value: c.id, label: c.name }))} onChange={setCategoryId} />
          </div>
        </div>
        <div>
          <span className="text-sm text-mist/70">Food type</span>
          <div className="mt-1.5 flex gap-2">
            {(['VEG', 'EGG', 'NONVEG'] as const).map((d) => (
              <button type="button" key={d} onClick={() => setDiet(d)} aria-pressed={diet === d} className={`club-press flex flex-1 items-center justify-center gap-2 rounded-xl border py-2 text-sm font-semibold ${diet === d ? 'border-lime' : 'border-white/15 text-mist/60'}`}>
                <DietMark diet={d} />
                {d === 'VEG' ? 'Veg' : d === 'EGG' ? 'Egg' : 'Non-veg'}
              </button>
            ))}
          </div>
        </div>

        <fieldset className="rounded-2xl border border-white/10 p-3">
          <legend className="px-1 text-sm text-mist/70">Nutrition per serving <span className="text-mist/40">(optional, players love it)</span></legend>
          <div className="grid grid-cols-4 gap-2">
            {([['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)'], ['calories', 'Calories']] as const).map(([key, label]) => (
              <label key={key} className="block text-xs">
                <span className={key === 'protein' ? 'font-semibold text-lime' : 'text-mist/60'}>{label}</span>
                <input
                  inputMode="numeric"
                  value={macros[key]}
                  onChange={(e) => setMacros((m) => ({ ...m, [key]: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                  className={`${field} px-2 text-center tabular-nums`}
                  placeholder="0"
                />
              </label>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-mist/45">Items with 15 g of protein or more are marked High protein on the menu.</p>
        </fieldset>

        <label className="block text-sm">
          <span className="text-mist/70">Tags, separated by commas (up to 5)</span>
          <input className={field} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="bestseller, new, spicy" />
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-[#d8f65a]" />
          Show this item on the menu
        </label>
      </form>
    </Sheet>
  )
}
