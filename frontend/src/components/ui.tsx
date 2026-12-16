import { ReactNode, useEffect, useState } from 'react'
import { ASSIGNMENT_STATUS, INCIDENT_STATUS, PRIORITY } from '../lib/types'

const incColors: Record<string, string> = {
  new: 'bg-blue-100 text-blue-800', verified: 'bg-sky-100 text-sky-800', dispatched: 'bg-orange-100 text-orange-800',
  in_progress: 'bg-amber-100 text-amber-800', closed: 'bg-green-100 text-green-800', false_alarm: 'bg-red-100 text-red-800',
}
const asgColors: Record<string, string> = {
  assigned: 'bg-blue-100 text-blue-800', accepted: 'bg-sky-100 text-sky-800', en_route: 'bg-orange-100 text-orange-800',
  arrived: 'bg-amber-100 text-amber-800', working: 'bg-amber-100 text-amber-800', completed: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800',
}

export const Chip = ({ children, cls = 'bg-slate-100 text-slate-700' }: { children: ReactNode; cls?: string }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>
)
export const IncidentStatus = ({ s }: { s: string }) => <Chip cls={incColors[s]}>{INCIDENT_STATUS[s] ?? s}</Chip>
export const AssignmentStatus = ({ s }: { s: string }) => <Chip cls={asgColors[s]}>{ASSIGNMENT_STATUS[s] ?? s}</Chip>
export const PriorityChip = ({ p }: { p: number }) => (
  <Chip cls={p === 3 ? 'bg-red-100 text-red-800' : p === 1 ? 'bg-slate-100 text-slate-700' : 'bg-yellow-100 text-yellow-800'}>{PRIORITY[p] ?? p}</Chip>
)

export function ErrorBox({ msg }: { msg: string }) {
  return msg ? <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</div> : null
}

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return n
}

export const fmtTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour12: false }) : '—')
export const fmtDist = (m?: number) => (m == null ? '' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`)

/** Bíp ngắn khi có SOS mới (WebAudio). */
export function beep() {
  try {
    const A = window.AudioContext || (window as any).webkitAudioContext
    const ctx = new A(); const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination)
    o.start(); setTimeout(() => { o.stop(); ctx.close() }, 350)
  } catch { /* trình duyệt chặn âm thanh */ }
}
