import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BellRing, MapPin, Phone, Video, X, Copy } from 'lucide-react'
import { api } from '../../lib/api'
import type { Assignment, Incident, LogEntry, Team } from '../../lib/types'
import { PRIORITY, logActionLabel } from '../../lib/types'
import MapView, { MapMarker } from '../../components/MapView'
import VideoPlayer from '../../components/VideoPlayer'
import { AssignmentStatus, Chip, ErrorBox, IncidentStatus, PriorityChip, Status, fmtDist, fmtTime, fmtTimeAgo, priorityEdge, useNow } from '../../components/ui'
import { useOpsData } from './OpsLayout'

const VIEWED_INCIDENTS_KEY = 'sos-dispatch:viewed-incidents'

function loadViewedIncidents() {
  try {
    const stored = localStorage.getItem(VIEWED_INCIDENTS_KEY)
    if (!stored) return new Set<number>()

    const ids: unknown = JSON.parse(stored)
    if (!Array.isArray(ids) || !ids.every((id): id is number => Number.isSafeInteger(id))) {
      console.error('Ignoring invalid saved SOS viewed-state data.')
      return new Set<number>()
    }
    return new Set(ids)
  } catch (error) {
    console.error('Could not load saved SOS viewed-state data.', error)
    return new Set<number>()
  }
}

export default function MapPage() {
  const { incidents, teams, alertInc, dismissAlert } = useOpsData()
  const [params, setParams] = useSearchParams()
  const [viewedIncidents, setViewedIncidents] = useState<Set<number>>(loadViewedIncidents)
  const selId = Number(params.get('incident')) || null
  const select = useCallback((id: number | null) => {
    if (id !== null) setViewedIncidents((viewed) => new Set(viewed).add(id))
    setParams(id ? { incident: String(id) } : {})
  }, [setParams])
  const now = useNow(60_000)

  useEffect(() => {
    try {
      localStorage.setItem(VIEWED_INCIDENTS_KEY, JSON.stringify([...viewedIncidents]))
    } catch (error) {
      console.error('Could not save SOS viewed-state data.', error)
    }
  }, [viewedIncidents])

  useEffect(() => {
    if (selId !== null) setViewedIncidents((viewed) => new Set(viewed).add(selId))
  }, [selId])

  const sel = incidents.find((i) => i.id === selId) ?? null
  // Hàng đợi: ưu tiên cao trước, cùng mức thì chờ lâu hơn trước
  const queue = useMemo(() => [...incidents].sort((a, b) => b.priority - a.priority || +new Date(a.createdAt) - +new Date(b.createdAt)), [incidents])
  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = incidents.map((i) => ({
      id: 'i' + i.id, lat: i.lat, lng: i.lng, kind: i.status === 'new' && !viewedIncidents.has(i.id) ? 'incident-new' : 'incident', label: i.code, selected: i.id === selId,
    }))
    teams.filter((t) => t.lat != null && t.active).forEach((t) => m.push({
      id: 't' + t.id, lat: t.lat!, lng: t.lng!, kind: t.status === 'busy' ? 'team-busy' : 'team', label: t.name, offline: !t.online,
    }))
    return m
  }, [incidents, teams, selId, viewedIncidents])

  const onSelect = useCallback((id: string) => { if (id[0] === 'i') select(Number(id.slice(1))) }, [select])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {alertInc && (
        <div data-testid="sos-alert" role="alert" className="flex flex-wrap items-center justify-between gap-2 bg-signal px-4 py-2 text-white">
          <span className="inline-flex items-center gap-2 font-semibold"><BellRing size={18} aria-hidden />SOS mới <span className="code text-lg">{alertInc.code}</span>{alertInc.reporterName && <span className="font-normal">· {alertInc.reporterName}</span>}</span>
          <span className="flex gap-2">
            <button className="btn min-h-[32px] bg-white py-1 text-signal-dark hover:bg-panel" onClick={() => { select(alertInc.id); dismissAlert() }}>Mở sự cố</button>
            <button className="btn min-h-[32px] border-white/60 py-1 text-white hover:bg-white/10" onClick={dismissAlert}>Bỏ qua</button>
          </span>
        </div>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
        <section className="flex max-h-56 w-full flex-none flex-col border-b border-line bg-panel lg:max-h-none lg:w-72 lg:border-b-0 lg:border-r" aria-label="Hàng đợi sự cố">
          <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Sự cố đang mở <span className="code ml-1 text-base">{incidents.length}</span></h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {queue.length === 0 && <p className="px-4 py-6 text-sm text-muted">Chưa có sự cố nào. Khi có người bấm SOS, tin sẽ hiện ở đây cùng âm báo.</p>}
            {queue.map((i) => (
              <button key={i.id} data-testid="incident-row" onClick={() => select(i.id)} aria-current={i.id === selId}
                className={`relative block w-full border-b border-line/70 py-2.5 pl-5 pr-3 text-left hover:bg-white ${i.id === selId ? 'bg-white incident-row-selected' : i.status === 'new' && !viewedIncidents.has(i.id) ? 'new-incident-row' : ''}`}>
                <i className={`absolute inset-y-0 left-0 w-1.5 ${priorityEdge(i.priority)}`} aria-hidden />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="code text-lg leading-none">{i.code}</span>
                  <span className="code text-sm text-muted" title="Thời điểm báo tin">{fmtTimeAgo(i.createdAt, now)}</span>
                </div>
                <div className="mt-1 truncate text-sm">{i.typeName || 'Chưa phân loại'}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {i.status === 'new' && viewedIncidents.has(i.id) ? <Status tone="grey">Đã xem</Status> : <IncidentStatus s={i.status} />}
                  {i.streamActive && <span className="inline-flex items-center gap-1 text-xs font-medium text-signal"><Video size={12} aria-hidden />Có video</span>}
                  {i.duplicateOf && <span className="text-xs font-medium text-warn-ink">Nghi trùng</span>}
                </div>
              </button>
            ))}
          </div>
        </section>
        <div className="relative min-h-[260px] min-w-0 flex-1">
          <MapView className="h-full w-full" markers={markers} onSelect={onSelect} />
          <div className="absolute bottom-3 left-3 space-y-1 border border-line bg-panel/95 px-3 py-2 text-xs">
            <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-signal" aria-hidden />Sự cố</div>
            <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-ok" aria-hidden />Đội sẵn sàng</div>
            <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-warn" aria-hidden />Đội đang xử lý</div>
            <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-muted/60" aria-hidden />Đội ngoại tuyến</div>
          </div>
        </div>
        {sel && <DetailPanel key={sel.id} inc={sel} teams={teams} onClose={() => select(null)} />}
      </div>
    </div>
  )
}

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-2 py-1 text-sm"><dt className="text-muted">{k}</dt><dd>{children}</dd></div>
)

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
  const coords = `${inc.lat.toFixed(5)}, ${inc.lng.toFixed(5)}`

  return (
    <aside className="w-full flex-none overflow-y-auto border-t border-line bg-panel lg:w-[400px] lg:border-l lg:border-t-0" data-testid="detail-panel">
      <header className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <div className="code text-3xl leading-none">{inc.code}</div>
          <div className="mt-2 flex flex-wrap items-center gap-3"><IncidentStatus s={inc.status} /><PriorityChip p={inc.priority} /></div>
        </div>
        <button className="rounded p-1.5 text-muted hover:bg-ink/10 hover:text-ink" onClick={onClose} aria-label="Đóng chi tiết"><X size={18} /></button>
      </header>
      <div className="space-y-0 px-4 pb-6">
        <div className="py-3"><VideoPlayer incidentId={inc.id} active={inc.streamActive} /></div>

        <dl className="section">
          <Row k="Vị trí">
            <span className="inline-flex flex-wrap items-center gap-x-2"><MapPin size={14} className="text-muted" aria-hidden />{coords} <Chip>±{Math.round(inc.accuracyM)} m</Chip>
              <button className="text-muted hover:text-ink" aria-label="Sao chép tọa độ" onClick={() => navigator.clipboard?.writeText(coords)}><Copy size={13} /></button></span>
          </Row>
          <Row k="Người báo">{inc.reporterName || 'Ẩn danh'} {inc.reporterPhone && <a className="link ml-1 inline-flex items-center gap-1" href={`tel:${inc.reporterPhone}`}><Phone size={13} aria-hidden />{inc.reporterPhone}</a>}</Row>
          <Row k="Nhận lúc">{fmtTime(inc.createdAt)}</Row>
          <Row k="Loại">{inc.typeName || 'Chưa phân loại'}</Row>
        </dl>
        {inc.duplicateOf && <div className="mb-3 border-l-4 border-warn bg-warn/15 px-3 py-2 text-sm">Nghi trùng với sự cố #{inc.duplicateOf} (cùng khu vực trong 15 phút). Kiểm tra trước khi điều động.</div>}
        <ErrorBox msg={err} />

        {inc.status === 'new' && (
          <div className="section space-y-2">
            <div className="section-title">Xác minh</div>
            <div className="grid grid-cols-2 gap-2">
              <select data-testid="sel-type" aria-label="Loại sự cố" className="input" value={typeId} onChange={(e) => onType(e.target.value)}>
                <option value="">Loại sự cố…</option>
                {types.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select data-testid="sel-prio" aria-label="Mức ưu tiên" className="input" value={prio} onChange={(e) => setPrio(Number(e.target.value))}>
                {[1, 2, 3].map((p) => <option key={p} value={p}>Ưu tiên: {PRIORITY[p]}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button data-testid="btn-verify" className="btn btn-ink flex-1" disabled={busy} onClick={() => run(() => post('verify', { typeId: typeId || null, priority: prio }))}>Xác minh</button>
              <button className="btn btn-line flex-1" disabled={busy} onClick={() => run(() => post('false-alarm', { note: 'Tin báo sai' }))}>Báo sai</button>
            </div>
          </div>
        )}
        {inc.status === 'verified' && (
          <div className="section"><button className="btn btn-line w-full" disabled={busy} onClick={() => run(() => post('false-alarm', { note: 'Báo sai sau xác minh' }))}>Đánh dấu báo sai / hủy</button></div>
        )}

        {asg.length > 0 && (
          <div className="section">
            <div className="section-title">Đội được điều động</div>
            {asg.map((a) => <div key={a.id} className="flex items-center justify-between py-1 text-sm"><span className="font-medium">{a.teamName}</span><AssignmentStatus s={a.status} /></div>)}
          </div>
        )}

        {canDispatch && (
          <div className="section">
            <div className="section-title">Đội gợi ý: gần nhất và sẵn sàng</div>
            {nearby.length === 0 && <p className="py-1 text-sm text-muted">Không có đội sẵn sàng trong bán kính 20 km.</p>}
            {nearby.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-3 py-2 text-sm hover:bg-white">
                <input data-testid="team-check" type="checkbox" className="h-4 w-4 accent-ink" checked={picked.includes(t.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
                <span className="flex-1 font-medium">{t.name}</span><span className="code text-muted">{fmtDist(t.distanceM)}</span>
              </label>
            ))}
            <button data-testid="btn-dispatch" className="btn btn-ink mt-2 w-full" disabled={busy || picked.length === 0}
              onClick={() => run(async () => { await post('dispatch', { teamIds: picked }); setPicked([]) })}>Điều động đội đã chọn{picked.length > 0 && ` (${picked.length})`}</button>
          </div>
        )}

        {inc.status === 'in_progress' && (
          <div className="section space-y-2">
            <div className="section-title">Kết thúc</div>
            <input className="input" placeholder="Ghi chú đóng sự cố" value={note} onChange={(e) => setNote(e.target.value)} />
            <button data-testid="btn-close" className="btn btn-ok w-full" disabled={busy} onClick={() => run(() => post('close', { note }))}>Đóng sự cố</button>
          </div>
        )}

        <div className="section">
          <div className="section-title">Nhật ký</div>
          {logs.length === 0 && <p className="text-sm text-muted">Chưa có ghi nhận.</p>}
          <ol className="border-l border-line pl-3">
            {logs.map((l) => (
              <li key={l.id} className="relative py-1 text-sm"><i className="absolute -left-[16px] top-[11px] h-2 w-2 bg-ink" aria-hidden />
                <span className="code mr-2 text-xs text-muted">{fmtTime(l.createdAt).split(' ')[0]}</span><b className="font-semibold">{l.actorName}</b> {l.note || logActionLabel(l.action)}</li>
            ))}
          </ol>
        </div>
      </div>
    </aside>
  )
}
