import { ReactNode, useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { ASSIGNMENT_STATUS, INCIDENT_STATUS, PRIORITY } from '../lib/types'

// Trạng thái = chấm màu + chữ (không dùng nền màu từng dòng để màu chỉ mang nghĩa nghiệp vụ)
const DOT = { red: 'bg-signal', amber: 'bg-warn', green: 'bg-ok', ink: 'bg-ink', grey: 'bg-muted/50' }
const incDot: Record<string, keyof typeof DOT> = { new: 'red', verified: 'ink', dispatched: 'amber', in_progress: 'green', closed: 'grey', false_alarm: 'grey' }
const asgDot: Record<string, keyof typeof DOT> = { assigned: 'amber', accepted: 'ink', en_route: 'green', arrived: 'green', working: 'green', completed: 'grey', rejected: 'red' }

export const Status = ({ children, tone = 'grey' }: { children: ReactNode; tone?: keyof typeof DOT }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium">
    <i className={`inline-block h-2.5 w-2.5 rounded-sm ${DOT[tone]}`} aria-hidden />{children}
  </span>
)
export const Chip = ({ children }: { children: ReactNode }) => (
  <span className="inline-block whitespace-nowrap rounded-sm border border-line bg-white px-1.5 py-px text-xs font-medium text-muted">{children}</span>
)
export const IncidentStatus = ({ s }: { s: string }) => <Status tone={incDot[s]}>{INCIDENT_STATUS[s] ?? 'Trạng thái khác'}</Status>
export const AssignmentStatus = ({ s }: { s: string }) => <Status tone={asgDot[s]}>{ASSIGNMENT_STATUS[s] ?? 'Trạng thái nhiệm vụ khác'}</Status>

/** Ưu tiên: mức cao nhất là khối đặc, mức giữa là viền vàng, mức thấp chỉ là chữ. */
export const PriorityChip = ({ p }: { p: number }) => {
  const base = 'inline-block whitespace-nowrap rounded-sm px-1.5 py-px font-cond text-sm font-bold leading-5'
  if (p === 3) return <span className={`${base} bg-signal text-white`}>{PRIORITY[p]}</span>
  if (p === 2) return <span className={`${base} border border-warn text-warn-ink`}>{PRIORITY[p]}</span>
  return <span className={`${base} text-muted`}>{PRIORITY[p] ?? p}</span>
}
export const priorityEdge = (p: number) => (p === 3 ? 'bg-signal' : p === 2 ? 'bg-warn' : 'bg-line')

export function ErrorBox({ msg }: { msg: string }) {
  return msg ? (
    <div role="alert" className="flex items-start gap-2 border-l-4 border-signal bg-signal/10 px-3 py-2 text-sm text-ink">
      <AlertTriangle size={16} className="mt-0.5 flex-none text-signal" aria-hidden />{msg}
    </div>
  ) : null
}

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return n
}

export const fmtTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour12: false }) : '—')
export const fmtDist = (m?: number) => (m == null ? '' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`)
/** Thời điểm tương đối tính từ lúc sự cố được báo. */
export const fmtTimeAgo = (iso: string, now: number) => {
  const timestamp = new Date(iso).getTime()
  if (!Number.isFinite(timestamp)) return '—'

  const minutes = Math.floor(Math.max(0, now - timestamp) / 60_000)
  if (minutes < 1) return 'Vừa xong'

  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days) return hours ? `${days} ngày ${hours} giờ trước` : `${days} ngày trước`
  if (hours) return `${hours} giờ trước`
  return `${minutes} phút trước`
}

/** Bíp ngắn khi có SOS mới (WebAudio). */
export function beep() {
  try {
    const A = window.AudioContext || (window as any).webkitAudioContext
    const ctx = new A(); const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination)
    o.start(); setTimeout(() => { o.stop(); ctx.close() }, 350)
  } catch { /* trình duyệt chặn âm thanh */ }
}

/** Tiến trình theo chuỗi bước thật (vòng đời sự cố / nhiệm vụ). `current` = chỉ số bước hiện tại; `allDone` = đã xong hết. */
export function Steps({ steps, current, allDone = false }: { steps: string[]; current: number; allDone?: boolean }) {
  return (
    <ol className="relative">
      {steps.map((label, i) => {
        const done = allDone || i < current
        const now = !allDone && i === current
        return (
          <li key={label} className="relative flex items-center gap-3 py-2 pl-0">
            {i < steps.length - 1 && <i className={`absolute left-[7px] top-[26px] h-full w-0.5 ${done ? 'bg-ink' : 'bg-line'}`} aria-hidden />}
            <i className={`relative z-10 box-border h-4 w-4 flex-none rounded-sm border-2 ${done ? 'border-ink bg-ink' : now ? 'border-ink bg-warn' : 'border-line bg-panel'}`} aria-hidden />
            <span className={`text-base ${now ? 'font-semibold' : done ? '' : 'text-muted'}`}>{label}{now && <span className="sr-only"> (hiện tại)</span>}</span>
          </li>
        )
      })}
    </ol>
  )
}
