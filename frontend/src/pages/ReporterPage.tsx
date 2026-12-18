import { useCallback, useEffect, useRef, useState } from 'react'
import { MapPin, MapPinOff, Phone, VideoOff, Loader2 } from 'lucide-react'
import { api, ApiError, deviceId } from '../lib/api'
import { whipPublish, Publisher } from '../lib/webrtc'
import type { CreateResult, TrackView } from '../lib/types'
import { ASSIGNMENT_STATUS, INCIDENT_STATUS } from '../lib/types'
import { ErrorBox, Steps } from '../components/ui'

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
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-panel" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="border-b border-line bg-warn/20 px-4 py-3 text-sm">
        <p><b>Nguyên mẫu nghiên cứu</b>, không thay thế tổng đài khẩn cấp. Nếu đang nguy hiểm thật, hãy gọi ngay:</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {['113', '114', '115'].map((n) => (
            <a key={n} href={`tel:${n}`} className="btn btn-line min-h-[44px] bg-white/60 font-cond text-xl font-bold"><Phone size={16} aria-hidden />{n}</a>
          ))}
        </div>
      </div>

      {phase !== 'active' ? (
        <main className="flex flex-1 flex-col gap-5 px-4 pb-8 pt-5">
          <h1 className="font-cond text-3xl font-bold leading-none">Báo tin khẩn cấp</h1>

          <div className={`flex items-center gap-3 border-l-4 px-3 py-2 text-sm ${fix ? 'border-ok bg-ok/10' : 'border-warn bg-warn/15'}`} role="status">
            {fix ? <MapPin size={18} className="flex-none text-ok" aria-hidden /> : gpsErr ? <MapPinOff size={18} className="flex-none text-warn-ink" aria-hidden /> : <Loader2 size={18} className="flex-none animate-spin" aria-hidden />}
            {fix
              ? <div><div className="font-semibold">Đã xác định vị trí của bạn</div><div className="text-muted">{fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} · sai số <span className="font-semibold text-ink">±{Math.round(fix.acc)} m</span></div></div>
              : <span>{gpsErr || 'Đang xác định vị trí…'}</span>}
          </div>

          <div className="flex flex-col items-center gap-3 py-2">
            <button data-testid="sos-button" onClick={sendSOS} disabled={phase === 'sending'} aria-label="Gửi SOS: đồng ý chia sẻ vị trí, camera và micro"
              className="flex h-52 w-52 items-center justify-center rounded-full bg-signal font-cond text-7xl font-extrabold tracking-wide text-white shadow-[0_0_0_8px_#F5F6F1,0_0_0_11px_#C7281F] active:bg-signal-dark disabled:opacity-70">
              {phase === 'sending' ? <Loader2 size={48} className="animate-spin" aria-hidden /> : 'SOS'}
            </button>
            <p className="max-w-[18rem] text-center text-sm text-muted">Bấm để đồng ý gửi vị trí và phát hình ảnh trực tiếp. Trình duyệt sẽ hỏi quyền camera và micro.</p>
          </div>

          <ErrorBox msg={err} />

          <div className="space-y-2 border-t border-line pt-4">
            <h2 className="mb-1 text-sm font-semibold text-muted">Để trực ban gọi lại (không bắt buộc)</h2>
            <input className="input" placeholder="Họ tên (tùy chọn)" aria-label="Họ tên" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            <input className="input" placeholder="Số điện thoại (tùy chọn)" aria-label="Số điện thoại" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <p className="text-xs text-muted">Vị trí và hình ảnh chỉ dùng để xử lý sự cố này. Video không được ghi lại.</p>
        </main>
      ) : (
        <main className="flex flex-1 flex-col gap-4 px-4 pb-8 pt-5">
          <div className="flex items-end justify-between border-b border-line pb-3">
            <div>
              <div className="text-sm text-muted">Mã sự cố của bạn</div>
              <div data-testid="incident-code" className="code text-4xl leading-none">{res?.code}</div>
            </div>
            <div className="text-right text-sm"><div className="text-muted">Trạng thái</div><div data-testid="track-status" className="font-semibold">{track ? INCIDENT_STATUS[track.status] ?? 'Trạng thái khác' : '…'}</div></div>
          </div>
          {res?.duplicate && <div className="border-l-4 border-warn bg-warn/15 px-3 py-2 text-sm">Đã có tin báo gần vị trí này. Tin của bạn vẫn được ghi nhận.</div>}

          <div className="relative aspect-video overflow-hidden rounded bg-ink">
            <video ref={preview} muted playsInline autoPlay className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-sm text-panel/85" style={{ display: video === 'live' ? 'none' : 'flex' }}>
              {video === 'starting' ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <VideoOff size={20} aria-hidden />}
              {video === 'starting' && 'Đang mở camera và kết nối…'}
              {video === 'denied' && 'Không có quyền camera/micro. Vị trí của bạn vẫn đã được gửi.'}
              {video === 'error' && 'Không phát được video. Vị trí của bạn vẫn đã được gửi.'}
              {video === 'none' && 'Đã dừng phát video.'}
            </div>
            {video === 'live' && <span data-testid="live-badge" className="absolute left-2 top-2 flex items-center gap-1.5 rounded-sm bg-signal px-2 py-0.5 text-xs font-bold text-white"><i className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden />Đang phát</span>}
          </div>

          <section aria-label="Tiến trình xử lý">
            {track?.status === 'false_alarm' ? (
              <p className="text-sm">Tin báo được đánh dấu không phù hợp. Nếu vẫn cần trợ giúp, hãy gọi 113/114/115.</p>
            ) : <Steps steps={STEPS.map((s) => s.label)} current={stepIdx} allDone={track?.status === 'closed'} />}
            {track?.assignments.length ? (
              <ul className="mt-2 border-t border-line pt-2 text-sm">
                {track.assignments.map((a, i) => <li key={i} className="flex justify-between py-1"><span className="font-medium">{a.teamName}</span><span className="text-muted">{ASSIGNMENT_STATUS[a.status] ?? 'Trạng thái nhiệm vụ khác'}</span></li>)}
              </ul>
            ) : null}
          </section>

          {finished ? (
            <button className="btn btn-ink btn-lg" onClick={() => { setPhase('ready'); setRes(null); setTrack(null) }}>Quay lại</button>
          ) : (
            <button className="btn btn-line btn-lg mt-auto" onClick={stopVideo} disabled={video === 'none'}>Dừng phát video</button>
          )}
        </main>
      )}
    </div>
  )
}
