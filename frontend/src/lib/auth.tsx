import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { api, getToken, setToken } from './api'
import type { User } from './types'

interface AuthCtx { user: User | null; token: string | null; loading: boolean; login: (u: string, p: string) => Promise<User>; logout: () => void }
const Ctx = createContext<AuthCtx>(null!)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setTok] = useState<string | null>(getToken())
  const [loading, setLoading] = useState(!!getToken())

  useEffect(() => {
    if (!token) { setLoading(false); return }
    api<User>('/auth/me').then(setUser).catch(() => { setToken(null); setTok(null) }).finally(() => setLoading(false))
  }, [token])

  const login = async (username: string, password: string) => {
    const r = await api<{ token: string; user: User }>('/auth/login', { body: { username, password }, token: null })
    setToken(r.token); setTok(r.token); setUser(r.user)
    return r.user
  }
  const logout = () => { setToken(null); setTok(null); setUser(null) }
  return <Ctx.Provider value={{ user, token, loading, login, logout }}>{children}</Ctx.Provider>
}
