import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { whepPlay, Viewer } from '../lib/webrtc'

/** Xem video trực tiếp của một sự cố (WHEP). Token xem do Backend cấp, sống ngắn. */
export default function VideoPlayer({ incidentId, active }: { incidentId: number; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle')
  const [muted, setMuted] = useState(true)
  const viewer = useRef<Viewer | null>(null)

  useEffect(() => {
    let dead = false
    setState('idle')
    if (!active) return
    setState('connecting')
    ;(async () => {
      try {
        const { token, path } = await api<{ token: string; path: string }>(`/incidents/${incidentId}/stream-token`, { method: 'POST', body: {} })
        const v = await whepPlay(path, token, (s) => { if (ref.current) { ref.current.srcObject = s; ref.current.play().catch(() => {}); setState('live') } },
          (cs) => { if (cs === 'failed' || cs === 'disconnected') setState('error') })
        if (dead) v.stop(); else viewer.current = v
      } catch { if (!dead) setState('error') }
    })()
    return () => { dead = true; viewer.current?.stop(); viewer.current = null }
  }, [incidentId, active])

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-800 text-white">
      <video ref={ref} data-testid="whep-video" autoPlay playsInline muted={muted} className="h-full w-full object-cover" />
      {state !== 'live' && (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm text-slate-200">
          {!active ? 'Người báo tin chưa phát video' : state === 'connecting' ? 'Đang kết nối video…' : state === 'error' ? 'Mất kết nối video' : ''}
        </div>
      )}
      {state === 'live' && (
        <>
          <span className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold">● TRỰC TIẾP</span>
          <button className="absolute bottom-2 right-2 rounded bg-black/60 px-2 py-1 text-xs" onClick={() => setMuted((m) => !m)}>{muted ? '🔇 Bật tiếng' : '🔊 Tắt tiếng'}</button>
        </>
      )}
    </div>
  )
}
