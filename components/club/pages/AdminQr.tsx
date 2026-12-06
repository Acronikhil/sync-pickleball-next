'use client'

import { useQuery } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { api, type CafeSettings, type CourtRow } from '@/lib/club/api'

interface Sticker {
  key: string
  title: string
  line: string
  url: string
}

/** One QR code as SVG markup, with room in the middle for the logo (high error correction keeps it readable). */
function useQrSvg(url: string) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let live = true
    QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'H', margin: 0, color: { dark: '#0d0820', light: '#ffffff' } })
      .then((s) => live && setSvg(s))
      .catch(() => live && setSvg(''))
    return () => {
      live = false
    }
  }, [url])
  return svg
}

function StickerCard({ s, large }: { s: Sticker; large: boolean }) {
  const svg = useQrSvg(s.url)
  return (
    <div className={`qr-sticker flex break-inside-avoid flex-col items-center rounded-3xl bg-white text-center text-[#0d0820] ${large ? 'p-7' : 'p-5'}`}>
      <p className="flex items-center gap-2 font-display text-sm font-extrabold tracking-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo.png" alt="" className="size-6 rounded-full" />
        Sync Café
      </p>
      <div className={`relative mt-4 ${large ? 'size-56' : 'size-40'}`}>
        <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
        {svg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/assets/logo.png" alt="" className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1 ${large ? 'size-14' : 'size-10'}`} />
        )}
      </div>
      <p className={`mt-4 font-display font-extrabold leading-none ${large ? 'text-4xl' : 'text-3xl'}`}>{s.title}</p>
      <p className="mt-2 text-sm font-semibold">{s.line}</p>
      <p className="mt-1 text-xs opacity-60">Pay with Dinks, online or at the counter</p>
    </div>
  )
}

/**
 * Printable QR stickers: one per café table and one per court. Scanning a
 * table's code opens the café with that table picked; a court's code brings
 * the order to whoever has a game on that court. Print on sticker paper or
 * plain A4 and cut along the cards.
 */
export function AdminQr() {
  const settings = useQuery({ queryKey: ['cafe-settings'], queryFn: () => api<CafeSettings>('/admin/cafe/settings') })
  const courts = useQuery({ queryKey: ['admin-courts'], queryFn: () => api<CourtRow[]>('/admin/courts') })
  const [which, setWhich] = useState<'all' | 'tables' | 'courts'>('all')
  const [large, setLarge] = useState(false)
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  const stickers = useMemo<Sticker[]>(() => {
    if (!origin) return []
    const out: Sticker[] = []
    if (which !== 'courts') {
      for (let t = 1; t <= (settings.data?.tables ?? 0); t++) {
        out.push({ key: `t${t}`, title: `Table ${t}`, line: 'Scan to order to your table', url: `${origin}/club/cafe/?table=${t}` })
      }
    }
    if (which !== 'tables') {
      for (const c of (courts.data ?? []).filter((x) => x.active)) {
        out.push({ key: c.id, title: c.name, line: 'Playing here? Scan to order to the court', url: `${origin}/club/cafe/?court=${c.id}` })
      }
    }
    return out
  }, [origin, which, settings.data, courts.data])

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="qr-no-print">
        <h1 className="font-display text-2xl font-extrabold">Table QR codes</h1>
        <p className="mt-1 text-sm text-mist/55">
          Stick one on each table and by each court. A scan opens the café with that table already picked, or brings the order to the court for whoever is playing there.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-white/10 p-1" role="group" aria-label="Which codes">
            {(['all', 'tables', 'courts'] as const).map((w) => (
              <button key={w} type="button" onClick={() => setWhich(w)} aria-pressed={which === w}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${which === w ? 'bg-cream text-night' : 'text-mist/65'}`}>
                {w === 'all' ? 'Tables and courts' : w === 'tables' ? 'Tables' : 'Courts'}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl border border-white/10 p-1" role="group" aria-label="Size">
            {[false, true].map((l) => (
              <button key={String(l)} type="button" onClick={() => setLarge(l)} aria-pressed={large === l}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${large === l ? 'bg-cream text-night' : 'text-mist/65'}`}>
                {l ? 'Large' : 'Small'}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => window.print()} disabled={stickers.length === 0}
            className="club-press ml-auto rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-night disabled:opacity-50">
            Print {stickers.length} {stickers.length === 1 ? 'sticker' : 'stickers'}
          </button>
        </div>
        <p className="mt-3 text-xs text-mist/45">
          The number of tables comes from Café menu, settings. Courts switched off aren&apos;t printed.
        </p>
      </div>

      {(settings.isLoading || courts.isLoading) && <p className="mt-6 text-mist/50">Loading…</p>}
      <div className={`qr-print mt-6 grid gap-5 ${large ? 'sm:grid-cols-2' : 'grid-cols-2 lg:grid-cols-3'}`}>
        {stickers.map((s) => <StickerCard key={s.key} s={s} large={large} />)}
      </div>
      <div className="h-16 qr-no-print" />
    </main>
  )
}
