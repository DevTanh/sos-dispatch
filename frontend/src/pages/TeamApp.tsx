import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { useEvents } from '../lib/ws'
import type { Assignment } from '../lib/types'
import { INCIDENT_STATUS } from '../lib/types'
import MapView, { MapMarker } from '../components/MapView'
import { AssignmentStatus, ErrorBox, PriorityChip, fmtTime } from '../components/ui'

const NEXT: Record<string, { to: string; label: string; cls: string }> = {
  accepted: { to: 'en_route', label: 'Bắt đầu di chuyển', cls: 'btn-blue' },
  en_route: { to: 'arrived', label: 'Xác nhận: Đã đến nơi', cls: 'btn-orange' },
  arrived: { to: 'working', label: 'Bắt đầu xử lý', cls: 'btn-orange' },
  working: { to: 'completed', label: 'Báo hoàn thành', cls: 'btn-green' },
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
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-white shadow-sm" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <header className="flex items-center justify-between bg-green-800 px-4 py-3 text-white">
        <div>
          <div className="text-base font-bold" data-testid="team-name">{user.teamName || user.fullName}</div>
          <div className="text-xs opacity-80">{connected ? '● Đang kết nối' : '○ Mất kết nối, đang thử lại…'}</div>
        </div>
        <button className="text-sm underline" onClick={logout}>Đăng xuất</button>
      </header>
      <div className="flex items-center justify-between border-b px-4 py-2 text-sm">
        <span>📍 Chia sẻ vị trí: <b>{share ? 'BẬT' : 'TẮT'}</b></span>
        <button className="btn btn-gray" onClick={() => setShare(!share)}>{share ? 'Tắt' : 'Bật'}</button>
      </div>
      <main className="flex flex-1 flex-col gap-3 p-4">
        <ErrorBox msg={err} />
        {!cur ? (
          <>
            <h2 className="text-sm font-semibold text-slate-600">Nhiệm vụ</h2>
            {list.length === 0 && <div className="card text-sm text-slate-500">Chưa có nhiệm vụ nào. Giữ trang này mở để nhận nhiệm vụ mới.</div>}
            {list.map((a) => (
              <button key={a.id} data-testid="assignment-card" className="card text-left" onClick={() => setSel(a.id)}>
                <div className="flex items-center justify-between">
                  <b>{a.incident?.code} · {a.incident?.typeName || 'Chưa phân loại'}</b>
                  <AssignmentStatus s={a.status} />
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  {a.incident && <PriorityChip p={a.incident.priority} />} <span>{fmtTime(a.createdAt)}</span>
                </div>
              </button>
            ))}
          </>
        ) : (
          <>
            <button className="text-left text-sm text-brand" onClick={() => setSel(null)}>← Danh sách nhiệm vụ</button>
            <div className="flex items-center justify-between">
              <h2 className="font-bold">{cur.incident?.code}</h2><AssignmentStatus s={cur.status} />
            </div>
            <MapView className="h-52 rounded-xl" markers={markers} />
            <div className="card space-y-1 text-sm">
              <div><b>Loại:</b> {cur.incident?.typeName || 'Chưa phân loại'} {cur.incident && <PriorityChip p={cur.incident.priority} />}</div>
              <div><b>Sự cố:</b> {cur.incident ? INCIDENT_STATUS[cur.incident.status] : ''}</div>
              <div><b>Vị trí:</b> {cur.incident?.lat.toFixed(5)}, {cur.incident?.lng.toFixed(5)} (±{Math.round(cur.incident?.accuracyM ?? 0)} m)</div>
              {cur.incident && <a className="text-brand underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${cur.incident.lat},${cur.incident.lng}`}>Chỉ đường</a>}
              {cur.incident?.reporterName && <div><b>Người báo:</b> {cur.incident.reporterName}</div>}
              {cur.incident?.reporterPhone && <div><b>Liên hệ:</b> <a className="text-brand underline" href={`tel:${cur.incident.reporterPhone}`}>{cur.incident.reporterPhone}</a></div>}
            </div>
            <div className="card">
              {cur.status === 'rejected' ? <div className="text-sm text-red-700">Bạn đã từ chối nhiệm vụ này.</div> : STEPS.map((s, i) => {
                const idx = STEPS.indexOf(cur.status)
                return <div key={s} className="flex items-center gap-3 py-1 text-sm">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs text-white ${i < idx || cur.status === 'completed' ? 'bg-green-600' : i === idx ? 'bg-orange-500' : 'bg-slate-300'}`}>{i < idx || cur.status === 'completed' ? '✓' : ''}</span>
                  <span className={i > idx ? 'text-slate-400' : ''}>{STEP_LABEL[s]}</span>
                </div>
              })}
            </div>
            {cur.status !== 'completed' && cur.status !== 'rejected' && (
              <>
                {cur.status === 'assigned' ? (
                  <>
                    <button data-testid="btn-accept" className="btn btn-green py-3 text-base" onClick={() => act(cur, 'accepted')}>Nhận nhiệm vụ</button>
                    <input className="input" placeholder="Lý do từ chối (nếu có)" value={note} onChange={(e) => setNote(e.target.value)} />
                    <button className="btn btn-gray" onClick={() => act(cur, 'rejected', note || 'Không thể nhận nhiệm vụ')}>Từ chối</button>
                  </>
                ) : (
                  <>
                    {cur.status === 'working' && <textarea className="input" rows={3} placeholder="Ghi chú / kết quả xử lý…" value={note} onChange={(e) => setNote(e.target.value)} />}
                    {NEXT[cur.status] && <button data-testid="btn-next" className={`btn py-3 text-base ${NEXT[cur.status].cls}`} onClick={() => act(cur, NEXT[cur.status].to, cur.status === 'working' ? note : '')}>{NEXT[cur.status].label}</button>}
                  </>
                )}
              </>
            )}
            {cur.note && <div className="text-xs text-slate-500">Ghi chú: {cur.note}</div>}
          </>
        )}
      </main>
    </div>
  )
}
