import { FormEvent, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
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
    <div className="grid min-h-full md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      <section className="flex flex-col justify-between bg-ink px-6 py-8 text-panel md:px-12 md:py-12">
        <div className="flex items-center gap-2 font-cond text-xl font-bold"><i className="h-3 w-3 bg-signal" aria-hidden />Điều phối SOS</div>
        <div className="my-10 max-w-md md:my-0">
          <h1 className="font-cond text-4xl font-bold leading-tight md:text-5xl">Điều phối sự cố khẩn cấp theo vị trí thật</h1>
          <p className="mt-4 text-base text-panel/75">Tiếp nhận SOS từ điện thoại, xem hiện trường, giao việc cho đội gần nhất.</p>
        </div>
        <p className="max-w-md text-sm text-panel/60">Nguyên mẫu nghiên cứu, chỉ dùng dữ liệu mô phỏng. Không thay thế 113/114/115.</p>
      </section>
      <main className="flex items-center px-6 py-10 md:px-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div>
            <h2 className="font-cond text-2xl font-bold">Đăng nhập hệ thống</h2>
            <p className="mt-1 text-sm text-muted">Dành cho trực ban, đội hiện trường và quản trị viên.</p>
          </div>
          <ErrorBox msg={err} />
          <div>
            <label className="label" htmlFor="username">Tên đăng nhập</label>
            <input id="username" className="input" value={u} onChange={(e) => setU(e.target.value)} autoFocus autoComplete="username" name="username" />
          </div>
          <div>
            <label className="label" htmlFor="password">Mật khẩu</label>
            <input id="password" className="input" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" name="password" />
          </div>
          <button className="btn btn-ink w-full" disabled={busy || !u || !p}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
          <a href="/" className="link inline-flex items-center gap-1 text-sm"><ArrowLeft size={14} aria-hidden />Về trang báo tin khẩn cấp</a>
        </form>
      </main>
    </div>
  )
}
