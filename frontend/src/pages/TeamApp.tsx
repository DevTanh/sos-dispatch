import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { useEvents } from '../lib/ws'
import type { Assignment } from '../lib/types'
import { INCIDENT_STATUS } from '../lib/types'
import MapView, { MapMarker } from '../components/MapView'
import { MapPin, Navigation, Phone, LogOut, ChevronLeft } from 'lucide-react'
import { AssignmentStatus, ErrorBox, PriorityChip, Steps, fmtTime, priorityEdge } from '../components/ui'

const NEXT: Record<string, { to: string; label: string; cls: string }> = {
  accepted: { to: 'en_route', label: 'Bắt đầu di chuyển', cls: 'btn-ink' },
  en_route: { to: 'arrived', label: 'Xác nhận: Đã đến nơi', cls: 'btn-ink' },
  arrived: { to: 'working', label: 'Bắt đầu xử lý', cls: 'btn-ink' },
  working: { to: 'completed', label: 'Báo hoàn thành', cls: 'btn-ok' },
}
const STEPS = ['assigned', 'accepted', 'en_route', 'arrived', 'working', 'completed']
const STEP_LABEL: Record<string, string> = { assigned: 'Nhận nhiệm vụ', accepted: 'Đã nhận', en_route: 'Đang di chuyển', arrived: 'Đã đến nơi', working: 'Đang xử lý', completed: 'Hoàn thành' }

export default function TeamApp() {
  const { user, token, logout, loading } = useAuth()
  const [list, setList] = useState<Assignment[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [share, setShare] = useState(true)
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null)
  const posRef = useRef(pos); posRef.current = pos

  const reload = useCallback(() => api<Assignment[]>('/my/assignments').then(setList).catch(() => {}), [])
  const { connected, send } = useEvents(token, (e) => {
    if (e.type === 'assignment.new') { reload(); try { navigator.vibrate?.(300) } catch { /* không hỗ trợ */ } }
  }, reload)

  // Chia sẻ vị trí của đội (cũng đóng vai trò Heartbeat): gửi qua WebSocket mỗi 5 giây, dự phòng bằng REST
  useEffect(() => {
    if (!share || !navigator.geolocation) return
    const w = navigator.geolocation.watchPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, { enableHighAccuracy: true, maximumAge: 3000 })
    const t = setInterval(() => {
      const p = posRef.current
      if (p && !send('team.location', p)) api('/my/location', { body: p }).catch(() => {})
    }, 5000)
    return () => { navigator.geolocation.clearWatch(w); clearInterval(t) }
  }, [share, send])
  useEffect(() => { if (share && pos) send('team.location', pos) }, [share, connected, pos === null])

  const act = async (a: Assignment, to: string, n = '') => {
    setErr('')
    try { await api(`/assignments/${a.id}/status`, { body: { status: to, note: n } }); setNote(''); await reload() }
    catch (e: any) { setErr(e.message) }
  }

  const cur = list.find((a) => a.id === sel) ?? null
  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = []
    if (cur?.incident) m.push({ id: 'inc', lat: cur.incident.lat, lng: cur.incident.lng, kind: 'incident', label: cur.incident.code })
    if (pos) m.push({ id: 'me', lat: pos.lat, lng: pos.lng, kind: 'self', label: 'Vị trí đội' })
    return m
  }, [cur, pos])

  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'team') return <Navigate to="/ops" replace />

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-panel" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-panel">
        <div>
          <div className="font-cond text-xl font-bold leading-tight" data-testid="team-name">{user.teamName || user.fullName}</div>
          <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-panel/75" role="status"><i className={`h-2 w-2 rounded-full ${connected ? 'bg-[#5FD0A8]' : 'bg-signal'}`} aria-hidden />{connected ? 'Đang kết nối' : 'Mất kết nối, đang thử lại…'}</div>
        </div>
        <button className="inline-flex items-center gap-1.5 rounded px-2 py-2 text-sm font-medium text-panel/85 hover:bg-white/10" onClick={logout}><LogOut size={16} aria-hidden />Đăng xuất</button>
      </header>
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm"><MapPin size={16} className={share ? 'text-ok' : 'text-muted'} aria-hidden />Chia sẻ vị trí đội: <b>{share ? 'Bật' : 'Tắt'}</b></span>
        <button role="switch" aria-checked={share} aria-label="Chia sẻ vị trí" onClick={() => setShare(!share)}
          className={`relative h-8 w-14 rounded-sm border-2 transition-colors ${share ? 'border-ok bg-ok' : 'border-line bg-white'}`}>
          <i className={`absolute top-0.5 h-5 w-5 rounded-sm transition-all ${share ? 'left-[30px] bg-white' : 'left-0.5 bg-muted'}`} aria-hidden />
        </button>
      </div>
      <main className="flex flex-1 flex-col gap-4 p-4">
        <ErrorBox msg={err} />
        {!cur ? (
          <>
            <h1 className="font-cond text-2xl font-bold">Nhiệm vụ</h1>
            {list.length === 0 && <p className="border border-dashed border-line px-4 py-8 text-center text-sm text-muted">Chưa có nhiệm vụ. Giữ trang này mở, nhiệm vụ mới sẽ hiện ở đây và máy sẽ rung.</p>}
            <div className="-mx-4 border-t border-line">
              {list.map((a) => (
                <button key={a.id} data-testid="assignment-card" className="relative block w-full border-b border-line py-3 pl-6 pr-4 text-left active:bg-white" onClick={() => setSel(a.id)}>
                  <i className={`absolute inset-y-0 left-0 w-1.5 ${priorityEdge(a.incident?.priority ?? 1)}`} aria-hidden />
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="code text-xl leading-none">{a.incident?.code}</span>
                    <AssignmentStatus s={a.status} />
                  </div>
                  <div className="mt-1 text-base">{a.incident?.typeName || 'Chưa phân loại'}</div>
                  <div className="mt-1 flex items-center gap-3 text-sm text-muted">{a.incident && <PriorityChip p={a.incident.priority} />}<span>{fmtTime(a.createdAt)}</span></div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button className="link -ml-1 inline-flex items-center gap-1 self-start py-1 text-base no-underline" onClick={() => setSel(null)}><ChevronLeft size={18} aria-hidden />Danh sách nhiệm vụ</button>
            <div className="flex items-end justify-between">
              <h1 className="code text-4xl leading-none">{cur.incident?.code}</h1><AssignmentStatus s={cur.status} />
            </div>
            <MapView className="h-52 rounded" markers={markers} />
            <dl className="divide-y divide-line border-y border-line text-base">
              <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-2"><dt className="text-muted">Loại</dt><dd className="flex flex-wrap items-center gap-2">{cur.incident?.typeName || 'Chưa phân loại'} {cur.incident && <PriorityChip p={cur.incident.priority} />}</dd></div>
              <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-2"><dt className="text-muted">Sự cố</dt><dd>{cur.incident ? INCIDENT_STATUS[cur.incident.status] : ''}</dd></div>
              <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-2"><dt className="text-muted">Vị trí</dt><dd>{cur.incident?.lat.toFixed(5)}, {cur.incident?.lng.toFixed(5)} <span className="text-muted">(±{Math.round(cur.incident?.accuracyM ?? 0)} m)</span></dd></div>
              {cur.incident?.reporterName && <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-2"><dt className="text-muted">Người báo</dt><dd>{cur.incident.reporterName}</dd></div>}
              {cur.incident?.reporterPhone && <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-2"><dt className="text-muted">Liên hệ</dt><dd><a className="link inline-flex items-center gap-1" href={`tel:${cur.incident.reporterPhone}`}><Phone size={15} aria-hidden />{cur.incident.reporterPhone}</a></dd></div>}
            </dl>
            {cur.incident && <a className="btn btn-line btn-lg" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${cur.incident.lat},${cur.incident.lng}`}><Navigation size={18} aria-hidden />Chỉ đường</a>}
            <section aria-label="Tiến độ nhiệm vụ">
              {cur.status === 'rejected'
                ? <p className="border-l-4 border-signal bg-signal/10 px-3 py-2 text-sm">Bạn đã từ chối nhiệm vụ này.</p>
                : <Steps steps={STEPS.map((s) => STEP_LABEL[s])} current={Math.max(0, STEPS.indexOf(cur.status))} allDone={cur.status === 'completed'} />}
            </section>
            {cur.status !== 'completed' && cur.status !== 'rejected' && (
              <div className="flex flex-col gap-3">
                {cur.status === 'assigned' ? (
                  <>
                    <button data-testid="btn-accept" className="btn btn-ok btn-lg" onClick={() => act(cur, 'accepted')}>Nhận nhiệm vụ</button>
                    <input className="input" placeholder="Lý do từ chối (nếu có)" aria-label="Lý do từ chối" value={note} onChange={(e) => setNote(e.target.value)} />
                    <button className="btn btn-line" onClick={() => act(cur, 'rejected', note || 'Không thể nhận nhiệm vụ')}>Từ chối</button>
                  </>
                ) : (
                  <>
                    {cur.status === 'working' && <textarea className="input" rows={3} placeholder="Ghi chú / kết quả xử lý…" aria-label="Ghi chú kết quả" value={note} onChange={(e) => setNote(e.target.value)} />}
                    {NEXT[cur.status] && <button data-testid="btn-next" className={`btn btn-lg ${NEXT[cur.status].cls}`} onClick={() => act(cur, NEXT[cur.status].to, cur.status === 'working' ? note : '')}>{NEXT[cur.status].label}</button>}
                  </>
                )}
              </div>
            )}
            {cur.note && <p className="text-sm text-muted">Ghi chú: {cur.note}</p>}
          </>
        )}
      </main>
    </div>
  )
}
