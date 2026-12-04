import { useEffect, useRef } from 'react'
import { API_BASE, getAccessToken, refreshSession } from '@/lib/club/api'

/**
 * Listens to a Server-Sent Events stream from the API and calls `onEvent`
 * with each event name. EventSource can't send our sign-in token, so this
 * reads the stream with fetch. It reconnects after a short pause whenever
 * the connection drops, and gets a fresh token if the old one expired.
 */
export function useLiveEvents(path: string, onEvent: (event: string, data: string) => void, enabled = true) {
  const handler = useRef(onEvent)
  useEffect(() => {
    handler.current = onEvent
  })

  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let controller: AbortController | null = null
    let retry = 1000

    async function connect() {
      while (!stopped) {
        controller = new AbortController()
        try {
          const res = await fetch(`${API_BASE}${path}`, {
            headers: { Authorization: `Bearer ${getAccessToken() ?? ''}`, Accept: 'text/event-stream' },
            credentials: 'include',
            signal: controller.signal,
          })
          if (res.status === 401) {
            await refreshSession()
            continue
          }
          if (!res.ok || !res.body) throw new Error(`stream ${res.status}`)
          retry = 1000
          // Anything missed while we were away: let the page reload its data.
          handler.current('connected', '')
          const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
          let buffer = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += value
            let end: number
            while ((end = buffer.indexOf('\n\n')) >= 0) {
              const block = buffer.slice(0, end)
              buffer = buffer.slice(end + 2)
              let event = 'message'
              const data: string[] = []
              for (const line of block.split('\n')) {
                if (line.startsWith('event:')) event = line.slice(6).trim()
                else if (line.startsWith('data:')) data.push(line.slice(5).trim())
              }
              if (data.length || event !== 'message') handler.current(event, data.join('\n'))
            }
          }
        } catch {
          if (stopped) return
        }
        await new Promise((r) => setTimeout(r, retry))
        retry = Math.min(retry * 2, 15000)
      }
    }

    connect()
    return () => {
      stopped = true
      controller?.abort()
    }
  }, [path, enabled])
}
