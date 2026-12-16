import { useEffect, useRef, useState, useCallback } from 'react'

export interface WsEvent { type: string; data: any }

/** WebSocket tự kết nối lại (backoff 1 → 10 giây). */
export function useEvents(token: string | null, onEvent: (e: WsEvent) => void, onOpen?: () => void) {
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const handler = useRef(onEvent); handler.current = onEvent
  const openH = useRef(onOpen); openH.current = onOpen

  useEffect(() => {
    if (!token) return
    let stop = false
    let retry = 1000
    let timer: number | undefined
    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${location.host}/ws?token=${encodeURIComponent(token)}`)
      wsRef.current = ws
      ws.onopen = () => { retry = 1000; setConnected(true); openH.current?.() }
      ws.onmessage = (m) => { try { handler.current(JSON.parse(m.data)) } catch { /* bỏ qua */ } }
      ws.onclose = () => {
        setConnected(false)
        if (!stop) { timer = window.setTimeout(connect, retry); retry = Math.min(retry * 2, 10000) }
      }
      ws.onerror = () => ws.close()
    }
    connect()
    return () => { stop = true; window.clearTimeout(timer); wsRef.current?.close() }
  }, [token])

  const send = useCallback((type: string, data: unknown) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) { ws.send(JSON.stringify({ type, data })); return true }
    return false
  }, [])
  return { connected, send }
}
