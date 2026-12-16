import { createContext, useContext } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL } from '../../lib/types'
import { useOps } from './useOps'

type OpsData = ReturnType<typeof useOps>
const OpsCtx = createContext<OpsData>(null!)
export const useOpsData = () => useContext(OpsCtx)

// Menu theo vai trò: quản trị viên thấy đầy đủ, cán bộ trực ban chỉ thấy mục liên quan (FR21)
const MENU = [
  { to: '/ops', label: '🗺 Bản đồ điều hành', end: true, roles: ['dispatcher', 'admin'] },
  { to: '/ops/incidents', label: '📋 Danh sách sự cố', roles: ['dispatcher', 'admin'] },
  { to: '/ops/teams', label: '🚑 Đội xử lý', roles: ['dispatcher', 'admin'] },
  { to: '/ops/logs', label: '📜 Nhật ký điều phối', roles: ['dispatcher', 'admin'] },
  { to: '/ops/users', label: '👤 Quản lý tài khoản', roles: ['admin'], adm: true },
  { to: '/ops/types', label: '⚙ Danh mục loại sự cố', roles: ['admin'], adm: true },
]

export default function OpsLayout() {
  const { user, token, logout, loading } = useAuth()
  const ops = useOps(user && user.role !== 'team' ? token : null)
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'team') return <Navigate to="/team" replace />
  return (
    <OpsCtx.Provider value={ops}>
      <div className="flex h-full">
        <aside className="hidden w-56 flex-none flex-col bg-navy text-slate-300 md:flex">
          <div className="px-5 py-4 text-lg font-bold text-white">SOS Dispatch</div>
          <nav className="flex-1">
            {MENU.filter((m) => m.roles.includes(user.role)).map((m) => (
              <NavLink key={m.to} to={m.to} end={m.end}
                className={({ isActive }) => `block px-5 py-3 text-sm ${isActive ? 'bg-brand text-white' : m.adm ? 'text-amber-300 hover:bg-white/10' : 'hover:bg-white/10'}`}>{m.label}</NavLink>
            ))}
          </nav>
          <div className="border-t border-white/10 p-4 text-xs">
            <div className="font-semibold text-white">{user.fullName}</div>
            <div>{ROLE_LABEL[user.role]}</div>
            <div className={ops.connected ? 'text-green-400' : 'text-red-400'}>{ops.connected ? '● Thời gian thực: kết nối' : '○ Mất kết nối, đang thử lại'}</div>
            <button className="mt-2 underline" onClick={logout}>Đăng xuất</button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1 overflow-x-auto bg-navy px-2 py-2 text-xs text-white md:hidden">
            {MENU.filter((m) => m.roles.includes(user.role)).map((m) => <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => `whitespace-nowrap rounded px-2 py-1 ${isActive ? 'bg-brand' : ''}`}>{m.label}</NavLink>)}
            <button className="ml-auto underline" onClick={logout}>Thoát</button>
          </div>
          <Outlet />
        </div>
      </div>
    </OpsCtx.Provider>
  )
}
