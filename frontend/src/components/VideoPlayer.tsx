import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX, VideoOff } from 'lucide-react'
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
    <div className="relative aspect-video w-full overflow-hidden rounded bg-ink text-panel">
      <video ref={ref} data-testid="whep-video" autoPlay playsInline muted={muted} className="h-full w-full object-cover" />
      {state !== 'live' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-sm text-panel/80">
          {state !== 'connecting' && <VideoOff size={22} aria-hidden />}
          {!active ? 'Người báo tin chưa phát video' : state === 'connecting' ? 'Đang kết nối video…' : state === 'error' ? 'Mất kết nối video' : ''}
        </div>
      )}
      {state === 'live' && (
        <>
          <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-sm bg-signal px-2 py-0.5 text-xs font-bold text-white"><i className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden />Trực tiếp</span>
          <button className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-sm bg-ink/80 px-2 py-1 text-xs font-medium text-panel" onClick={() => setMuted((m) => !m)}>
            {muted ? <VolumeX size={14} aria-hidden /> : <Volume2 size={14} aria-hidden />}{muted ? 'Bật tiếng' : 'Tắt tiếng'}
          </button>
        </>
      )}
    </div>
  )
}
