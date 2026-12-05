'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, api, post, type Booking } from '@/lib/club/api'
import { rupees } from '@/lib/club/time'

interface Payment {
  id: string
  bookingId: string
  amount: number
  gateway: 'fake' | 'cashfree' | 'razorpay' | string
  status: string
  checkout: Record<string, unknown>
}

/** Loads a gateway's checkout script once. */
function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve()
    const s = document.createElement('script')
    s.src = src
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('script'))
    document.head.append(s)
  })
}

/** Opens Cashfree or Razorpay's own payment window. */
async function openGateway(p: Payment, onDone: () => void) {
  if (p.gateway === 'cashfree') {
    await loadScript('https://sdk.cashfree.com/js/v3/cashfree.js')
    const sandbox = String(p.checkout.environment ?? '').toLowerCase() === 'sandbox'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cashfree = (window as any).Cashfree({ mode: sandbox ? 'sandbox' : 'production' })
    await cashfree.checkout({ paymentSessionId: p.checkout.paymentSessionId, redirectTarget: '_modal' })
    onDone()
  } else if (p.gateway === 'razorpay') {
    await loadScript('https://checkout.razorpay.com/v1/checkout.js')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rzp = new (window as any).Razorpay({
      key: p.checkout.keyId,
      order_id: p.checkout.razorpayOrderId,
      amount: p.amount * 100,
      currency: 'INR',
      name: 'Sync Pickleball',
      description: 'Court booking',
      theme: { color: '#5537a8' },
      handler: onDone,
      modal: { ondismiss: onDone },
    })
    rzp.open()
  }
}

/**
 * "Pay online" for a booking still to be paid at the club. On the demo (the
 * test gateway) it asks for a pretend payment; with a real gateway it opens
 * Cashfree's or Razorpay's own window. The booking turns "Paid online" when
 * the payment is confirmed on our side, never just because the window closed.
 */
export function PayOnline({ booking }: { booking: Booking }) {
  const queries = useQueryClient()
  const options = useQuery({ queryKey: ['payment-options'], queryFn: () => api<{ online: boolean }>('/me/payments/options'), staleTime: 300_000 })
  const [test, setTest] = useState<Payment | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = () => queries.invalidateQueries({ queryKey: ['bookings'] })
  const start = useMutation({
    mutationFn: () => post<Payment>(`/me/bookings/${booking.id}/pay`),
    onSuccess: async (p) => {
      if (p.status === 'PAID') return refresh()
      if (p.gateway === 'fake') return setTest(p)
      try {
        await openGateway(p, async () => {
          // Ask our side whether it went through (the gateway also tells us directly).
          await api<Payment>(`/me/payments/${p.id}`).catch(() => null)
          refresh()
        })
      } catch {
        setError("The payment window didn't open. Please try again, or pay at the club.")
      }
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not start the payment. Please try again.'),
  })
  const testPay = useMutation({
    mutationFn: (id: string) => post<Payment>(`/me/payments/${id}/test-pay`),
    onSuccess: () => {
      setTest(null)
      refresh()
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'The test payment failed. Please try again.'),
  })

  if (!options.data?.online || booking.source !== 'SITE' || booking.payMode !== 'AT_CLUB' || booking.toPay <= 0 || booking.status !== 'CONFIRMED') {
    return null
  }

  return (
    <div className="mt-3">
      {test ? (
        <div className="rounded-xl border border-lime/30 bg-lime/[0.07] p-3 text-sm">
          <p className="font-semibold text-cream">Test payment</p>
          <p className="mt-0.5 text-mist/70">This is the demo, so no money moves. Pay {rupees(test.amount)} to see how it works.</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => testPay.mutate(test.id)}
              disabled={testPay.isPending}
              className="club-press rounded-full bg-lime px-4 py-2 font-semibold text-night disabled:opacity-50"
            >
              {testPay.isPending ? 'Paying…' : `Pay ${rupees(test.amount)}`}
            </button>
            <button onClick={() => setTest(null)} className="rounded-full px-4 py-2 text-mist/60 hover:text-cream">
              Not now
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => {
            setError(null)
            start.mutate()
          }}
          disabled={start.isPending}
          className="club-press rounded-full border border-lime/50 px-4 py-2 text-sm font-semibold text-lime hover:bg-lime/10 disabled:opacity-50"
        >
          {start.isPending ? 'Opening…' : `Pay ${rupees(booking.toPay)} online`}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-coral" role="alert">{error}</p>}
    </div>
  )
}
