import { useEffect, useRef, useState } from 'react'
import { getConfig } from '../lib/api'

export interface MapMarker {
  id: string
  lat: number
  lng: number
  kind: 'incident' | 'incident-new' | 'team' | 'team-busy' | 'self'
  label?: string
  selected?: boolean
  offline?: boolean
}

const COLORS: Record<MapMarker['kind'], string> = {
  incident: '#C7281F', 'incident-new': '#C7281F', team: '#1F6F5C', 'team-busy': '#E0A100', self: '#1E2A27',
}

interface Props {
  markers: MapMarker[]
  onSelect?: (id: string) => void
  className?: string
  /** Tự co giãn để thấy mọi điểm (mặc định bật) */
  autoFit?: boolean
}

/** Bản đồ Goong Map (khi đã cấu hình khóa) hoặc bản đồ giản lược dự phòng khi chưa có khóa / không có WebGL. */
export default function MapView(props: Props) {
  const [mode, setMode] = useState<'loading' | 'goong' | 'simple'>('loading')
  const [key, setKey] = useState('')
  useEffect(() => {
    getConfig().then((c) => {
      if (!c.goongMapTilesKey) return setMode('simple')
      setKey(c.goongMapTilesKey); setMode('goong')
    }).catch(() => setMode('simple'))
  }, [])
  if (mode === 'loading') return <div className={props.className + ' bg-paper'} />
  if (mode === 'simple') return <SimpleMap {...props} />
  return <GoongMap {...props} mapKey={key} onFail={() => setMode('simple')} />
}

function pinEl(m: MapMarker, onClick?: () => void) {
  // Sự cố là hình vuông, đội là hình tròn: phân biệt được cả khi không thấy màu
  const size = m.selected ? 28 : 20
  const radius = m.kind === 'incident' || m.kind === 'incident-new' ? '3px' : '50%'
  const el = document.createElement('div')
  el.style.cssText = `width:${size}px;height:${size}px;border-radius:${radius};background:${m.offline ? '#8A948F' : COLORS[m.kind]};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:pointer`
  if (m.kind === 'incident-new') el.classList.add('pin-new')
  if (m.label) {
    const l = document.createElement('div')
    l.textContent = m.label
    l.style.cssText = 'position:absolute;left:' + (size + 4) + 'px;top:-2px;background:#1E2A27;border-radius:2px;padding:1px 6px;font:600 12px Barlow,system-ui,sans-serif;white-space:nowrap;color:#F5F6F1'
    el.appendChild(l)
  }
  if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick() })
  return el
}

function GoongMap({ markers, onSelect, className, autoFit = true, mapKey, onFail }: Props & { mapKey: string; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<any>(null)
  const lib = useRef<any>(null)
  const pins = useRef<Map<string, any>>(new Map())
  const fitted = useRef(false)
  const focused = useRef<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        const g = (await import('@goongmaps/goong-js')).default
        await import('@goongmaps/goong-js/dist/goong-js.css')
        if (dead || !box.current) return
        g.accessToken = mapKey
        lib.current = g
        map.current = new g.Map({ container: box.current, style: 'https://tiles.goong.io/assets/goong_map_web.json', center: [105.8542, 21.0285], zoom: 12 })
        map.current.addControl(new g.NavigationControl(), 'top-right')
        map.current.on('error', (e: any) => { if (e?.error?.status === 401 || e?.error?.status === 403) onFail() })
        map.current.once('load', () => {
          map.current.resize()
          map.current.fire('sos-ready')
        })
      } catch { onFail() }
    })()
    return () => { dead = true; map.current?.remove(); map.current = null; pins.current.clear() }
  }, [mapKey])

  useEffect(() => {
    const container = box.current
    if (!container) return
    const observer = new ResizeObserver(() => map.current?.resize())
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const g = lib.current, m = map.current
    if (!g || !m) { const t = setTimeout(() => setTick((x) => x + 1), 300); return () => clearTimeout(t) }
    const seen = new Set<string>()
    markers.forEach((mk) => {
      seen.add(mk.id)
      pins.current.get(mk.id)?.remove()
      const p = new g.Marker({ element: pinEl(mk, onSelect ? () => onSelect(mk.id) : undefined) }).setLngLat([mk.lng, mk.lat]).addTo(m)
      pins.current.set(mk.id, p)
    })
    pins.current.forEach((p, id) => { if (!seen.has(id)) { p.remove(); pins.current.delete(id) } })
    const selected = markers.find((x) => x.selected)
    if (selected) {
      if (focused.current !== selected.id) {
        focused.current = selected.id
        fitted.current = true
        m.flyTo({ center: [selected.lng, selected.lat], zoom: 16, duration: 700 })
      }
    } else {
      focused.current = null
      if (autoFit && markers.length && !fitted.current) {
        fitted.current = true
        const b = new g.LngLatBounds()
        markers.forEach((x) => b.extend([x.lng, x.lat]))
        m.fitBounds(b, { padding: 70, maxZoom: 16, duration: 0 })
      }
    }
  }, [markers, onSelect, tick])

  return <div ref={box} className={className} style={{ minHeight: 200 }} />
}

/** Bản đồ giản lược: chiếu tọa độ lên khung SVG, không cần khóa bản đồ. */
function SimpleMap({ markers, onSelect, className, autoFit = true }: Props) {
  const W = 800, H = 600, PAD = 70
  const selected = markers.find((m) => m.selected)
  const pts = selected ? [selected] : markers.length ? markers : [{ lat: 21.0285, lng: 105.8542 } as MapMarker]
  let minLat = Math.min(...pts.map((m) => m.lat)), maxLat = Math.max(...pts.map((m) => m.lat))
  let minLng = Math.min(...pts.map((m) => m.lng)), maxLng = Math.max(...pts.map((m) => m.lng))
  const minSpan = 0.01
  if (maxLat - minLat < minSpan) { const c = (maxLat + minLat) / 2; minLat = c - minSpan / 2; maxLat = c + minSpan / 2 }
  if (maxLng - minLng < minSpan) { const c = (maxLng + minLng) / 2; minLng = c - minSpan / 2; maxLng = c + minSpan / 2 }
  void autoFit
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180)
  const spanX = (maxLng - minLng) * k, spanY = maxLat - minLat
  const s = Math.min((W - 2 * PAD) / spanX, (H - 2 * PAD) / spanY)
  const ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2
  const px = (lng: number) => ox + (lng - minLng) * k * s
  const py = (lat: number) => H - (oy + (lat - minLat) * s)
  const grid = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  return (
    <div className={'overflow-hidden ' + (className ?? '')}>
     <div className="relative h-full w-full bg-[#DDE3D8]">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <rect width={W} height={H} fill="#DDE3D8" />
        {grid.map((i) => <line key={'v' + i} x1={(W / 8) * i} y1={0} x2={(W / 8) * i} y2={H} stroke="#F5F6F1" strokeWidth={i % 2 ? 3 : 8} />)}
        {grid.map((i) => <line key={'h' + i} x1={0} y1={(H / 8) * i} x2={W} y2={(H / 8) * i} stroke="#F5F6F1" strokeWidth={i % 2 ? 3 : 8} />)}
        {markers.map((m) => {
          const sq = m.kind === 'incident' || m.kind === 'incident-new'
          const r = m.selected ? 14 : 10
          const fill = m.offline ? '#8A948F' : COLORS[m.kind]
          return (
            <g key={m.id} transform={`translate(${px(m.lng)},${py(m.lat)})`} className="cursor-pointer" onClick={() => onSelect?.(m.id)}>
              {m.kind === 'incident-new' && <circle r="22" fill={COLORS[m.kind]} opacity=".25"><animate attributeName="r" from="12" to="30" dur="1.6s" repeatCount="indefinite" /></circle>}
              {sq ? <rect x={-r} y={-r} width={r * 2} height={r * 2} rx="3" fill={fill} stroke="#fff" strokeWidth="3" /> : <circle r={r} fill={fill} stroke="#fff" strokeWidth="3" />}
              {m.label && (
                <g transform="translate(18,-4)">
                  <rect x="0" y="-13" rx="2" width={m.label.length * 7.4 + 12} height="20" fill="#1E2A27" />
                  <text x="6" y="2" fontSize="13" fontWeight="600" fill="#F5F6F1">{m.label}</text>
                </g>
              )}
            </g>
          )
        })}
      </svg>
      <div className="absolute right-2 top-2 border border-line bg-panel/95 px-2 py-1 text-xs text-muted">
        Bản đồ giản lược: chưa cấu hình khóa Goong Map
      </div>
     </div>
    </div>
  )
}
