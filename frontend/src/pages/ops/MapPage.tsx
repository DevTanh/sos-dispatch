import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import type { Assignment, Incident, LogEntry, Team } from '../../lib/types'
import { PRIORITY } from '../../lib/types'
import MapView, { MapMarker } from '../../components/MapView'
import VideoPlayer from '../../components/VideoPlayer'
import { AssignmentStatus, Chip, ErrorBox, IncidentStatus, PriorityChip, fmtDist, fmtTime } from '../../components/ui'
import { useOpsData } from './OpsLayout'

export default function MapPage() {
  const { incidents, teams, types, alertInc, dismissAlert } = useOpsData()
  const [params, setParams] = useSearchParams()
  const selId = Number(params.get('incident')) || null
  const select = useCallback((id: number | null) => setParams(id ? { incident: String(id) } : {}), [setParams])

  const sel = incidents.find((i) => i.id === selId) ?? null
  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = incidents.map((i) => ({
      id: 'i' + i.id, lat: i.lat, lng: i.lng, kind: i.status === 'new' ? 'incident-new' : 'incident', label: i.code, selected: i.id === selId,
    }))
    teams.filter((t) => t.lat != null && t.active).forEach((t) => m.push({
      id: 't' + t.id, lat: t.lat!, lng: t.lng!, kind: t.status === 'busy' ? 'team-busy' : 'team', label: t.name, offline: !t.online,
    }))
    return m
  }, [incidents, teams, selId])

  const onSelect = useCallback((id: string) => { if (id[0] === 'i') select(Number(id.slice(1))) }, [select])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {alertInc && (
        <div data-testid="sos-alert" className="flex items-center justify-between bg-red-100 px-4 py-2 text-sm font-semibold text-red-800">
          <span>🔔 SOS mới: {alertInc.code} {alertInc.reporterName && `– ${alertInc.reporterName}`}</span>
          <span className="flex gap-2">
            <button className="btn btn-red py-1" onClick={() => { select(alertInc.id); dismissAlert() }}>Mở</button>
            <button className="btn btn-gray py-1" onClick={dismissAlert}>Đóng</button>
          </span>
        </div>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
        <div className="relative min-h-[260px] min-w-0 flex-1">
          <MapView className="h-full w-full" markers={markers} onSelect={onSelect} />
          <div className="absolute left-3 top-3 max-h-[70%] w-60 overflow-y-auto rounded-xl bg-white/95 p-2 shadow">
            <div className="mb-1 px-1 text-xs font-semibold uppercase text-slate-500">Sự cố đang mở ({incidents.length})</div>
            {incidents.length === 0 && <div className="px-1 py-2 text-xs text-slate-500">Hiện không có sự cố nào.</div>}
            {incidents.map((i) => (
              <button key={i.id} data-testid="incident-row" onClick={() => select(i.id)}
                className={`mb-1 block w-full rounded-lg border px-2 py-1.5 text-left text-xs ${i.id === selId ? 'border-brand bg-blue-50' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-center justify-between"><b>{i.code}</b><IncidentStatus s={i.status} /></div>
                <div className="mt-0.5 flex items-center gap-1 text-slate-500">
                  <PriorityChip p={i.priority} />{i.streamActive && <span className="text-red-600">● video</span>}{i.duplicateOf && <span className="text-amber-700">nghi trùng</span>}
                </div>
              </button>
            ))}
          </div>
          <div className="absolute bottom-3 right-3 rounded bg-white/90 px-2 py-1 text-xs shadow">🔴 Sự cố &nbsp; 🔵 Đội sẵn sàng &nbsp; 🟠 Đội đang xử lý</div>
        </div>
        {sel && <DetailPanel key={sel.id} inc={sel} teams={teams} onClose={() => select(null)} />}
      </div>
    </div>
  )
}

function DetailPanel({ inc, teams, onClose }: { inc: Incident; teams: Team[]; onClose: () => void }) {
  const { types } = useOpsData()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [typeId, setTypeId] = useState<number | ''>(inc.typeId ?? '')
  const [prio, setPrio] = useState<number>(inc.priority)
  const [note, setNote] = useState('')
  const [nearby, setNearby] = useState<Team[]>([])
  const [picked, setPicked] = useState<number[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [asg, setAsg] = useState<Assignment[]>(inc.assignments ?? [])

  const canDispatch = ['verified', 'dispatched', 'in_progress'].includes(inc.status)
  const online = teams.map((t) => `${t.id}${t.online}${t.status}`).join()

  useEffect(() => {
    if (!canDispatch) return
    api<Team[]>(`/incidents/${inc.id}/nearby-teams?radius=20000&limit=6`).then(setNearby).catch(() => {})
  }, [inc.id, inc.status, asg.length, online, canDispatch])
  useEffect(() => { api<LogEntry[]>(`/incidents/${inc.id}/logs`).then(setLogs).catch(() => {}) }, [inc.id, inc.status, inc.updatedAt])
  useEffect(() => { api<Incident>(`/incidents/${inc.id}`).then((r) => setAsg(r.assignments ?? [])).catch(() => {}) }, [inc.id, inc.status, inc.updatedAt])

  const run = async (fn: () => Promise<unknown>) => {
    setErr(''); setBusy(true)
    try { await fn() } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  const post = (path: string, body: unknown = {}) => api(`/incidents/${inc.id}/${path}`, { body })
  const onType = (v: string) => {
    const id = v ? Number(v) : ''
    setTypeId(id)
    const t = types.find((x) => x.id === id); if (t) setPrio(t.defaultPriority)
  }

  return (
    <aside className="w-full flex-none overflow-y-auto border-l border-slate-200 bg-white p-4 lg:w-[400px]" data-testid="detail-panel">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-lg font-bold">{inc.code} <IncidentStatus s={inc.status} /></div>
        <button className="text-slate-500" onClick={onClose}>✕</button>
      </div>
      <VideoPlayer incidentId={inc.id} active={inc.streamActive} />
      <div className="card mt-3 space-y-1 text-sm">
        <div>📍 {inc.lat.toFixed(5)}, {inc.lng.toFixed(5)} <Chip>±{Math.round(inc.accuracyM)} m</Chip></div>
        <div>👤 {inc.reporterName || 'Ẩn danh'} {inc.reporterPhone && <a className="text-brand underline" href={`tel:${inc.reporterPhone}`}>· {inc.reporterPhone}</a>}</div>
        <div>🕒 Nhận lúc {fmtTime(inc.createdAt)}</div>
        <div>🏷 {inc.typeName || 'Chưa phân loại'} · <PriorityChip p={inc.priority} /></div>
        {inc.duplicateOf && <div className="rounded bg-amber-50 px-2 py-1 text-amber-800">⚠ Nghi trùng với sự cố #{inc.duplicateOf} (cùng khu vực trong 15 phút).</div>}
      </div>
      <ErrorBox msg={err} />

      {inc.status === 'new' && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select data-testid="sel-type" className="input" value={typeId} onChange={(e) => onType(e.target.value)}>
              <option value="">Loại sự cố…</option>
              {types.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select data-testid="sel-prio" className="input" value={prio} onChange={(e) => setPrio(Number(e.target.value))}>
              {[1, 2, 3].map((p) => <option key={p} value={p}>Ưu tiên: {PRIORITY[p]}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button data-testid="btn-verify" className="btn btn-green flex-1" disabled={busy} onClick={() => run(() => post('verify', { typeId: typeId || null, priority: prio }))}>Xác minh</button>
            <button className="btn btn-red flex-1" disabled={busy} onClick={() => run(() => post('false-alarm', { note: 'Tin báo sai' }))}>Báo sai</button>
          </div>
        </div>
      )}
      {inc.status === 'verified' && (
        <button className="btn btn-red mt-3 w-full" disabled={busy} onClick={() => run(() => post('false-alarm', { note: 'Báo sai sau xác minh' }))}>Đánh dấu báo sai / hủy</button>
      )}

      {asg.length > 0 && (
        <div className="card mt-3">
          <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Đội được điều động</div>
          {asg.map((a) => <div key={a.id} className="flex items-center justify-between py-1 text-sm"><span>{a.teamName}</span><AssignmentStatus s={a.status} /></div>)}
        </div>
      )}

      {canDispatch && (
        <div className="card mt-3">
          <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Đội gợi ý (gần nhất, sẵn sàng)</div>
          {nearby.length === 0 && <div className="py-1 text-sm text-slate-500">Không có đội sẵn sàng trong bán kính 20 km.</div>}
          {nearby.map((t) => (
            <label key={t.id} className="flex items-center gap-2 py-1 text-sm">
              <input data-testid="team-check" type="checkbox" checked={picked.includes(t.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
              <span className="flex-1">{t.name}</span><span className="text-slate-500">{fmtDist(t.distanceM)}</span>
            </label>
          ))}
          <button data-testid="btn-dispatch" className="btn btn-blue mt-2 w-full" disabled={busy || picked.length === 0}
            onClick={() => run(async () => { await post('dispatch', { teamIds: picked }); setPicked([]) })}>Điều động đội đã chọn</button>
        </div>
      )}

      {inc.status === 'in_progress' && (
        <div className="card mt-3 space-y-2">
          <input className="input" placeholder="Ghi chú đóng sự cố" value={note} onChange={(e) => setNote(e.target.value)} />
          <button data-testid="btn-close" className="btn btn-green w-full" disabled={busy} onClick={() => run(() => post('close', { note }))}>Đóng sự cố</button>
        </div>
      )}

      <div className="card mt-3">
        <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Nhật ký</div>
        {logs.map((l) => <div key={l.id} className="border-t border-slate-100 py-1 text-xs"><span className="text-slate-400">{fmtTime(l.createdAt)}</span> <b>{l.actorName}</b> {l.note || l.action}</div>)}
      </div>
    </aside>
  )
}
