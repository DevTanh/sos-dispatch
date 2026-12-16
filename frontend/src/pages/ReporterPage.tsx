import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError, deviceId } from '../lib/api'
import { whipPublish, Publisher } from '../lib/webrtc'
import type { CreateResult, TrackView } from '../lib/types'
import { ASSIGNMENT_STATUS, INCIDENT_STATUS } from '../lib/types'
import { ErrorBox } from '../components/ui'

interface Fix { lat: number; lng: number; acc: number }
type Phase = 'ready' | 'sending' | 'active'

const STEPS: { key: string; label: string }[] = [
  { key: 'new', label: 'Trung tâm đã tiếp nhận' },
  { key: 'verified', label: 'Đã xác minh sự cố' },
  { key: 'dispatched', label: 'Đã điều động đội xử lý' },
  { key: 'in_progress', label: 'Đội đang xử lý tại hiện trường' },
  { key: 'closed', label: 'Hoàn tất' },
]

export default function ReporterPage() {
  const [phase, setPhase] = useState<Phase>('ready')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [fix, setFix] = useState<Fix | null>(null)
  const [gpsErr, setGpsErr] = useState('')
  const [err, setErr] = useState('')
  const [res, setRes] = useState<CreateResult | null>(null)
  const [track, setTrack] = useState<TrackView | null>(null)
  const [video, setVideo] = useState<'none' | 'starting' | 'live' | 'denied' | 'error'>('none')
  const fixRef = useRef<Fix | null>(null)
  const preview = useRef<HTMLVideoElement>(null)
  const pub = useRef<Publisher | null>(null)
  const media = useRef<MediaStream | null>(null)

  // Theo dõi GPS ngay khi mở trang để lúc bấm SOS đã có sẵn vị trí
  useEffect(() => {
    if (!navigator.geolocation) { setGpsErr('Trình duyệt không hỗ trợ định vị'); return }
    const id = navigator.geolocation.watchPosition(
      (p) => { const f = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; fixRef.current = f; setFix(f); setGpsErr('') },
      (e) => setGpsErr(e.code === 1 ? 'Bạn chưa cho phép truy cập vị trí. Hãy bật quyền vị trí cho trang này.' : 'Chưa xác định được vị trí. Hãy bật GPS và thử lại.'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [])

  const currentFix = (): Promise<Fix> =>
    new Promise((resolve, reject) => {
      if (fixRef.current) return resolve(fixRef.current)
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
        () => reject(new Error('Không lấy được vị trí. Hãy bật GPS và cấp quyền vị trí, sau đó thử lại.')),
        { enableHighAccuracy: true, timeout: 10000 },
      )
    })

  const stopVideo = useCallback(async () => {
    await pub.current?.stop(); pub.current = null
    media.current?.getTracks().forEach((t) => t.stop()); media.current = null
    setVideo('none')
  }, [])

  const startVideo = useCallback(async (r: CreateResult) => {
    setVideo('starting')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true })
    } catch {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }) }
      catch { setVideo('denied'); return }
    }
    media.current = stream
    if (preview.current) { preview.current.srcObject = stream; preview.current.play().catch(() => {}) }
    try { pub.current = await whipPublish(r.mediaPath, r.publishToken, stream); setVideo('live') }
    catch { setVideo('error') }
  }, [])

  const sendSOS = async () => {
    setErr(''); setPhase('sending')
    try {
      const f = await currentFix()
      const r = await api<CreateResult>('/incidents', {
        body: { lat: f.lat, lng: f.lng, accuracy: f.acc, name, phone }, token: null, headers: { 'X-Device-Id': deviceId() },
      })
      setRes(r); setPhase('active')
      startVideo(r)
    } catch (e: any) {
      setPhase('ready')
      setErr(e instanceof ApiError && e.status === 429 ? e.message : e.message || 'Không gửi được tín hiệu, vui lòng thử lại hoặc gọi 113/114/115.')
    }
  }

  // Sau khi gửi: cập nhật vị trí và theo dõi trạng thái định kỳ
  useEffect(() => {
    if (phase !== 'active' || !res) return
    const poll = () => api<TrackView>(`/track/${res.code}`, { token: null }).then(setTrack).catch(() => {})
    poll()
    const t1 = setInterval(poll, 3000)
    const t2 = setInterval(() => {
      const f = fixRef.current
      if (f) api(`/track/${res.code}/location`, { body: { lat: f.lat, lng: f.lng, accuracy: f.acc }, token: res.publishToken }).catch(() => {})
    }, 5000)
    return () => { clearInterval(t1); clearInterval(t2) }
  }, [phase, res])

  useEffect(() => () => { pub.current?.stop(); media.current?.getTracks().forEach((t) => t.stop()) }, [])

  const finished = track && (track.status === 'closed' || track.status === 'false_alarm')
  useEffect(() => { if (finished) stopVideo() }, [finished, stopVideo])

  const stepIdx = track ? Math.max(0, STEPS.findIndex((s) => s.key === track.status)) : 0

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-white shadow-sm" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <header className="bg-red-700 px-4 py-3 text-white">
        <h1 className="text-lg font-bold">Báo tin khẩn cấp</h1>
      </header>
      <div className="bg-amber-50 px-4 py-2 text-xs text-amber-900">
        <b>Nguyên mẫu nghiên cứu</b> – không thay thế tổng đài khẩn cấp. Tình huống nguy hiểm thật, hãy gọi{' '}
        <a className="font-bold underline" href="tel:113">113</a> · <a className="font-bold underline" href="tel:114">114</a> · <a className="font-bold underline" href="tel:115">115</a>.
      </div>

      {phase !== 'active' ? (
        <main className="flex flex-1 flex-col gap-4 p-4">
          <p className="text-center text-sm text-slate-600">Bấm nút bên dưới khi cần trợ giúp. Không cần đăng nhập.</p>
          <div className="flex justify-center py-4">
            <button data-testid="sos-button" onClick={sendSOS} disabled={phase === 'sending'}
              className="sos-btn flex h-48 w-48 items-center justify-center rounded-full bg-gradient-to-b from-red-500 to-red-800 text-5xl font-black text-white shadow-xl disabled:opacity-60">
              {phase === 'sending' ? '…' : 'SOS'}
            </button>
          </div>
          <ErrorBox msg={err} />
          <input className="input" placeholder="Họ tên (tùy chọn)" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          <input className="input" placeholder="Số điện thoại (tùy chọn)" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
          <div className="card text-sm">
            {fix ? <>📍 Vị trí: {fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} <span className="ml-1 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">±{Math.round(fix.acc)} m</span></>
              : <span className="text-slate-500">{gpsErr || 'Đang xác định vị trí…'}</span>}
          </div>
          <p className="text-xs text-slate-500">Khi bấm SOS, trình duyệt sẽ xin quyền camera và micro để gửi hình ảnh trực tiếp cho trung tâm. Vị trí, hình ảnh chỉ dùng để xử lý sự cố.</p>
        </main>
      ) : (
        <main className="flex flex-1 flex-col gap-3 p-4">
          <div className="card">
            <div className="text-xs text-slate-500">Mã sự cố của bạn</div>
            <div data-testid="incident-code" className="text-lg font-bold tracking-wide">{res?.code}</div>
            {res?.duplicate && <div className="mt-1 text-xs text-amber-700">Đã có tin báo gần vị trí này; tin của bạn vẫn được ghi nhận.</div>}
          </div>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-800">
            <video ref={preview} muted playsInline autoPlay className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm text-slate-200" style={{ display: video === 'live' ? 'none' : 'flex' }}>
              {video === 'starting' && 'Đang mở camera và kết nối…'}
              {video === 'denied' && 'Không có quyền camera/micro. Vị trí của bạn vẫn đã được gửi.'}
              {video === 'error' && 'Không phát được video. Vị trí của bạn vẫn đã được gửi.'}
              {video === 'none' && 'Đã dừng phát video.'}
            </div>
            {video === 'live' && <span data-testid="live-badge" className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">● ĐANG PHÁT</span>}
          </div>
          <div className="card">
            <div className="mb-1 text-sm font-semibold">Trạng thái xử lý: <span data-testid="track-status">{track ? INCIDENT_STATUS[track.status] : '…'}</span></div>
            {track?.status === 'false_alarm' ? (
              <p className="text-sm text-slate-600">Tin báo được đánh dấu không phù hợp. Nếu vẫn cần trợ giúp, hãy gọi 113/114/115.</p>
            ) : STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center gap-3 py-1.5 text-sm">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs text-white ${i < stepIdx || track?.status === 'closed' ? 'bg-green-600' : i === stepIdx ? 'bg-orange-500' : 'bg-slate-300'}`}>{i < stepIdx || track?.status === 'closed' ? '✓' : ''}</span>
                <span className={i > stepIdx ? 'text-slate-400' : ''}>{s.label}</span>
              </div>
            ))}
            {track?.assignments.map((a, i) => <div key={i} className="mt-1 text-xs text-slate-600">• {a.teamName}: {ASSIGNMENT_STATUS[a.status]}</div>)}
          </div>
          {finished ? (
            <button className="btn btn-blue" onClick={() => { setPhase('ready'); setRes(null); setTrack(null) }}>Quay lại</button>
          ) : (
            <button className="btn btn-red mt-auto" onClick={stopVideo} disabled={video === 'none'}>Kết thúc phát video</button>
          )}
        </main>
      )}
    </div>
  )
}
