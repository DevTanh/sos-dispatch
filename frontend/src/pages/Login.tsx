import { FormEvent, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ErrorBox } from '../components/ui'

export const homeFor = (role?: string) => (role === 'team' ? '/team' : '/ops')

export default function Login() {
  const { login, user } = useAuth()
  const nav = useNavigate()
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={homeFor(user.role)} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { nav(homeFor((await login(u, p)).role), { replace: true }) }
    catch (ex: any) { setErr(ex.message) }
    finally { setBusy(false) }
  }
  return (
    <div className="flex min-h-full items-center justify-center bg-navy p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div>
          <h1 className="text-xl font-bold text-navy">Đăng nhập hệ thống</h1>
          <p className="text-sm text-slate-500">Cán bộ trực ban · Đội xử lý hiện trường · Quản trị viên</p>
        </div>
        <ErrorBox msg={err} />
        <input className="input" placeholder="Tên đăng nhập" value={u} onChange={(e) => setU(e.target.value)} autoFocus autoComplete="username" name="username" />
        <input className="input" type="password" placeholder="Mật khẩu" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" name="password" />
        <button className="btn btn-blue w-full" disabled={busy || !u || !p}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
        <a href="/" className="block text-center text-sm text-brand hover:underline">← Về trang báo tin khẩn cấp</a>
      </form>
    </div>
  )
}
