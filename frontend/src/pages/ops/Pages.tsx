import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { Incident, IncidentType, LogEntry, Team, User } from '../../lib/types'
import { INCIDENT_STATUS, ROLE_LABEL, TEAM_KIND_LABEL, logActionLabel } from '../../lib/types'
import { ErrorBox, IncidentStatus, PriorityChip, Status, fmtTime } from '../../components/ui'
import { useOpsData } from './OpsLayout'

const Page = ({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="flex-1 overflow-y-auto p-4 md:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="font-cond text-3xl font-bold">{title}</h1>{right}</div>
    {children}
  </div>
)
const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="surface overflow-x-auto">
    <table className="w-full"><thead><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{children}</tbody></table>
  </div>
)

// ---------- Danh sách sự cố ----------
export function IncidentsPage() {
  const nav = useNavigate()
  const [filter, setFilter] = useState('active')
  const [list, setList] = useState<Incident[]>([])
  const load = useCallback(() => api<Incident[]>(`/incidents?status=${filter}`).then(setList), [filter])
  useEffect(() => { load() }, [load])
  const { incidents } = useOpsData()
  useEffect(() => { load() }, [incidents.length])
  return (
    <Page title="Danh sách sự cố" right={
      <select className="input w-48" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="active">Đang mở</option><option value="all">Tất cả</option>
        {Object.entries(INCIDENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>}>
      <Table head={['Mã', 'Loại', 'Ưu tiên', 'Trạng thái', 'Người báo', 'Thời gian', '']}>
        {list.map((i) => (
          <tr key={i.id}>
            <td className="td"><span className="code text-base">{i.code}</span></td><td className="td">{i.typeName || '—'}</td><td className="td"><PriorityChip p={i.priority} /></td>
            <td className="td"><IncidentStatus s={i.status} /></td><td className="td">{i.reporterName || 'Ẩn danh'}</td><td className="td whitespace-nowrap">{fmtTime(i.createdAt)}</td>
            <td className="td"><button className="link" onClick={() => nav(`/ops?incident=${i.id}`)}>Mở</button></td>
          </tr>))}
        {list.length === 0 && <tr><td className="td text-muted" colSpan={7}>Không có sự cố nào ở bộ lọc này.</td></tr>}
      </Table>
    </Page>
  )
}

// ---------- Đội xử lý ----------
export function TeamsPage() {
  const { user } = useAuth()
  const { teams, reload } = useOpsData()
  const admin = user?.role === 'admin'
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [kind, setKind] = useState('rescue'); const [err, setErr] = useState('')
  const add = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    try { await api('/teams', { body: { code, name, kind } }); setCode(''); setName(''); reload() } catch (ex: any) { setErr(ex.message) }
  }
  const toggle = async (t: Team) => { try { await api(`/teams/${t.id}`, { method: 'PUT', body: { name: t.name, kind: t.kind, active: !t.active } }); reload() } catch (ex: any) { setErr(ex.message) } }
  const rename = async (t: Team) => {
    const n = prompt('Tên đội', t.name); if (!n) return
    try { await api(`/teams/${t.id}`, { method: 'PUT', body: { name: n, kind: t.kind, active: t.active } }); reload() } catch (ex: any) { setErr(ex.message) }
  }
  return (
    <Page title="Đội xử lý hiện trường">
      <ErrorBox msg={err} />
      {admin && (
        <form onSubmit={add} className="surface mb-4 flex p-3 flex-wrap items-end gap-2">
          <input className="input w-32" placeholder="Mã đội" value={code} onChange={(e) => setCode(e.target.value)} />
          <input className="input w-60" placeholder="Tên đội" value={name} onChange={(e) => setName(e.target.value)} />
          <select className="input w-40" value={kind} onChange={(e) => setKind(e.target.value)}><option value="rescue">Cứu nạn</option><option value="medical">Y tế</option><option value="fire">PCCC</option></select>
          <button className="btn btn-ink" disabled={!code || !name}>Thêm đội</button>
        </form>)}
      <Table head={['Mã', 'Tên đội', 'Loại đội', 'Trạng thái', 'Kết nối', 'Lần kết nối gần nhất', ...(admin ? ['Thao tác'] : [])]}>
        {teams.map((t) => (
          <tr key={t.id} className={t.active ? '' : 'opacity-50'}>
            <td className="td">{t.code}</td><td className="td font-semibold">{t.name}</td><td className="td">{TEAM_KIND_LABEL[t.kind] ?? 'Khác'}</td>
            <td className="td"><Status tone={t.status === 'busy' ? 'amber' : 'green'}>{t.status === 'busy' ? 'Đang xử lý' : 'Sẵn sàng'}</Status></td>
            <td className="td"><Status tone={t.online ? 'green' : 'grey'}>{t.online ? 'Trực tuyến' : 'Ngoại tuyến'}</Status></td>
            <td className="td">{fmtTime(t.lastSeen)}</td>
            {admin && <td className="td space-x-3"><button className="link" onClick={() => rename(t)}>Sửa</button><button className="link" onClick={() => toggle(t)}>{t.active ? 'Khóa' : 'Mở khóa'}</button></td>}
          </tr>))}
      </Table>
    </Page>
  )
}

// ---------- Nhật ký ----------
export function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  useEffect(() => { const f = () => api<LogEntry[]>('/logs?limit=300').then(setLogs).catch(() => {}); f(); const t = setInterval(f, 5000); return () => clearInterval(t) }, [])
  return (
    <Page title="Nhật ký điều phối">
      <Table head={['Thời gian', 'Sự cố', 'Người thực hiện', 'Hành động', 'Chuyển trạng thái', 'Ghi chú']}>
        {logs.map((l) => (
          <tr key={l.id}><td className="td whitespace-nowrap">{fmtTime(l.createdAt)}</td><td className="td"><span className="code text-base">{l.incidentCode}</span></td><td className="td">{l.actorName}</td>
            <td className="td">{logActionLabel(l.action)}</td><td className="td">{l.fromStatus && `${INCIDENT_STATUS[l.fromStatus] ?? 'Trạng thái khác'} → `}{INCIDENT_STATUS[l.toStatus] ?? 'Trạng thái khác'}</td><td className="td">{l.note}</td></tr>))}
      </Table>
    </Page>
  )
}

// ---------- Tài khoản (quản trị) ----------
export function UsersPage() {
  const { user: me } = useAuth()
  const { teams } = useOpsData()
  const [users, setUsers] = useState<User[]>([])
  const [err, setErr] = useState('')
  const [f, setF] = useState({ username: '', password: '', fullName: '', role: 'dispatcher', teamId: '' })
  const load = useCallback(() => api<User[]>('/users').then(setUsers).catch((e) => setErr(e.message)), [])
  useEffect(() => { load() }, [load])
  const add = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    try { await api('/users', { body: { ...f, teamId: f.role === 'team' ? Number(f.teamId) || null : null } }); setF({ ...f, username: '', password: '', fullName: '' }); load() } catch (ex: any) { setErr(ex.message) }
  }
  const put = async (u: User, patch: Partial<User> & { password?: string }) => {
    setErr('')
    try { await api(`/users/${u.id}`, { method: 'PUT', body: { fullName: u.fullName, role: u.role, teamId: u.teamId, active: u.active, ...patch } }); load() } catch (ex: any) { setErr(ex.message) }
  }
  return (
    <Page title="Quản lý tài khoản">
      <ErrorBox msg={err} />
      <form onSubmit={add} className="surface mb-4 flex p-3 flex-wrap items-end gap-2">
        <input className="input w-36" placeholder="Tên đăng nhập" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        <input className="input w-36" type="password" placeholder="Mật khẩu (≥ 8 ký tự)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <input className="input w-48" placeholder="Họ tên" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
        <select className="input w-44" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        {f.role === 'team' && <select className="input w-44" value={f.teamId} onChange={(e) => setF({ ...f, teamId: e.target.value })}><option value="">Chọn đội…</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}
        <button className="btn btn-ink" disabled={!f.username || !f.password || !f.fullName}>Thêm tài khoản</button>
      </form>
      <Table head={['Tên đăng nhập', 'Họ tên', 'Vai trò', 'Đội', 'Trạng thái', 'Thao tác']}>
        {users.map((u) => (
          <tr key={u.id} className={u.active ? '' : 'opacity-50'}>
            <td className="td font-semibold">{u.username}</td><td className="td">{u.fullName}</td><td className="td">{ROLE_LABEL[u.role]}</td><td className="td">{u.teamName || '—'}</td>
            <td className="td"><Status tone={u.active ? 'green' : 'grey'}>{u.active ? 'Hoạt động' : 'Đã khóa'}</Status></td>
            <td className="td space-x-3">
              {u.id !== me?.id && <button className="link" onClick={() => put(u, { active: !u.active })}>{u.active ? 'Khóa' : 'Mở khóa'}</button>}
              <button className="link" onClick={() => { const p = prompt('Mật khẩu mới (≥ 8 ký tự)'); if (p) put(u, { password: p }) }}>Đặt lại mật khẩu</button>
            </td>
          </tr>))}
      </Table>
    </Page>
  )
}

// ---------- Danh mục loại sự cố (quản trị) ----------
export function TypesPage() {
  const [types, setTypes] = useState<IncidentType[]>([])
  const [err, setErr] = useState('')
  const [f, setF] = useState({ code: '', name: '', priority: 2 })
  const load = useCallback(() => api<IncidentType[]>('/incident-types').then(setTypes), [])
  useEffect(() => { load() }, [load])
  const add = async (e: FormEvent) => { e.preventDefault(); setErr(''); try { await api('/incident-types', { body: f }); setF({ code: '', name: '', priority: 2 }); load() } catch (ex: any) { setErr(ex.message) } }
  const put = async (t: IncidentType, patch: object) => { try { await api(`/incident-types/${t.id}`, { method: 'PUT', body: { name: t.name, priority: t.defaultPriority, active: t.active, ...patch } }); load() } catch (ex: any) { setErr(ex.message) } }
  return (
    <Page title="Danh mục loại sự cố">
      <ErrorBox msg={err} />
      <form onSubmit={add} className="surface mb-4 flex p-3 flex-wrap items-end gap-2">
        <input className="input w-32" placeholder="Mã" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
        <input className="input w-60" placeholder="Tên loại sự cố" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className="input w-44" value={f.priority} onChange={(e) => setF({ ...f, priority: Number(e.target.value) })}><option value={1}>Ưu tiên: Thấp</option><option value={2}>Ưu tiên: Trung bình</option><option value={3}>Ưu tiên: Khẩn cấp</option></select>
        <button className="btn btn-ink" disabled={!f.code || !f.name}>Thêm loại</button>
      </form>
      <Table head={['Mã', 'Tên', 'Ưu tiên mặc định', 'Trạng thái', 'Thao tác']}>
        {types.map((t) => (
          <tr key={t.id} className={t.active ? '' : 'opacity-50'}>
            <td className="td">{t.code}</td><td className="td font-semibold">{t.name}</td>
            <td className="td"><select className="input w-40" value={t.defaultPriority} onChange={(e) => put(t, { priority: Number(e.target.value) })}><option value={1}>Thấp</option><option value={2}>Trung bình</option><option value={3}>Khẩn cấp</option></select></td>
            <td className="td"><Status tone={t.active ? 'green' : 'grey'}>{t.active ? 'Đang dùng' : 'Ngừng dùng'}</Status></td>
            <td className="td"><button className="link" onClick={() => put(t, { active: !t.active })}>{t.active ? 'Ngừng dùng' : 'Dùng lại'}</button></td>
          </tr>))}
      </Table>
    </Page>
  )
}
