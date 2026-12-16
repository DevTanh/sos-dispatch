import type { AppConfig } from './types'

const TOKEN_KEY = 'sos_token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) { super(message) }
}

export function deviceId(): string {
  let id = localStorage.getItem('sos_device')
  if (!id) {
    id = (crypto.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now())
    localStorage.setItem('sos_device', id)
  }
  return id
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; token?: string | null; headers?: Record<string, string> } = {}): Promise<T> {
  const token = opts.token === undefined ? getToken() : opts.token
  const res = await fetch('/api/v1' + path, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...opts.headers,
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  })
  if (res.status === 204) return undefined as T
  let data: any = null
  try { data = await res.json() } catch { /* không có nội dung */ }
  if (!res.ok) {
    if (res.status === 401 && getToken() && !path.startsWith('/auth/login')) { setToken(null); location.href = '/login' }
    throw new ApiError(res.status, data?.error ?? 'Có lỗi xảy ra', Number(res.headers.get('Retry-After')) || undefined)
  }
  return data as T
}

let cfgPromise: Promise<AppConfig> | null = null
export const getConfig = () => (cfgPromise ??= api<AppConfig>('/config', { token: null }))
