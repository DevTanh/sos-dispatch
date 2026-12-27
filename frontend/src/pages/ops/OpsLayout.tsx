import { createContext, useContext } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { LogOut, Map, List, Siren, ScrollText, UserCog, Tags } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL } from '../../lib/types'
import { useOps } from './useOps'

type OpsData = ReturnType<typeof useOps>
const OpsCtx = createContext<OpsData>(null!)
export const useOpsData = () => useContext(OpsCtx)

// Menu theo vai trò: quản trị viên thấy đầy đủ, cán bộ trực ban chỉ thấy mục liên quan (FR21)
const MENU = [
  { to: '/ops', label: 'Bản đồ điều hành', Icon: Map, end: true, roles: ['dispatcher', 'admin'] },
  { to: '/ops/incidents', label: 'Danh sách sự cố', Icon: List, roles: ['dispatcher', 'admin'] },
  { to: '/ops/teams', label: 'Đội xử lý', Icon: Siren, roles: ['dispatcher', 'admin'] },
  { to: '/ops/logs', label: 'Nhật ký điều phối', Icon: ScrollText, roles: ['dispatcher', 'admin'] },
  { to: '/ops/users', label: 'Quản lý tài khoản', Icon: UserCog, roles: ['admin'], adm: true },
  { to: '/ops/types', label: 'Danh mục loại sự cố', Icon: Tags, roles: ['admin'], adm: true },
]

export default function OpsLayout() {
  const { user, token, logout, loading } = useAuth()
  const ops = useOps(user && user.role !== 'team' ? token : null)
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'team') return <Navigate to="/team" replace />
  const items = MENU.filter((m) => m.roles.includes(user.role))
  const link = (active: boolean) => `flex items-center gap-2.5 border-l-2 px-4 py-2 text-sm font-medium ${active ? 'border-primary bg-paper text-ink' : 'border-transparent text-muted hover:bg-paper hover:text-ink'}`
  const live = (
    <span className="inline-flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${ops.connected ? 'bg-ok' : 'bg-signal'}`} aria-hidden />{ops.connected ? 'Thời gian thực: đã kết nối' : 'Mất kết nối, đang thử lại'}</span>
  )
  return (
    <OpsCtx.Provider value={ops}>
      <div className="flex h-full">
        <aside className="hidden w-56 flex-none flex-col border-r border-line bg-panel md:flex">
          <div className="flex items-center gap-2 border-b border-line px-4 py-4 font-cond text-xl font-bold"><i className="h-3 w-3 bg-signal" aria-hidden />Điều phối SOS</div>
          <nav className="flex-1 py-2">
            {items.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => link(isActive)}>
                <m.Icon size={18} aria-hidden />{m.label}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-1 border-t border-line p-4 text-sm">
            <div className="font-semibold">{user.fullName}</div>
            <div className="text-muted">{ROLE_LABEL[user.role]}</div>
            <div className="pt-1 text-xs text-muted" role="status">{live}</div>
            <button className="link mt-2 inline-flex items-center gap-1.5 text-sm" onClick={logout}><LogOut size={14} aria-hidden />Đăng xuất</button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-line bg-panel px-2 py-2 text-sm md:hidden">
            {items.map((m) => <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => `whitespace-nowrap rounded px-3 py-1.5 font-medium ${isActive ? 'bg-primary text-white' : ''}`}>{m.label}</NavLink>)}
            <button className="link ml-auto px-2" onClick={logout}>Thoát</button>
          </div>
          <Outlet />
        </div>
      </div>
    </OpsCtx.Provider>
  )
}
