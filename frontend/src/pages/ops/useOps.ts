import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useEvents } from '../../lib/ws'
import type { Incident, IncidentType, Team } from '../../lib/types'
import { beep } from '../../components/ui'

const active = (s: string) => s !== 'closed' && s !== 'false_alarm'

/** Dữ liệu thời gian thực cho giao diện điều hành: sự cố đang mở, đội xử lý, loại sự cố. */
export function useOps(token: string | null) {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [types, setTypes] = useState<IncidentType[]>([])
  const [alertInc, setAlertInc] = useState<Incident | null>(null)

  const reload = useCallback(() => {
    api<Incident[]>('/incidents?status=active').then(setIncidents).catch(() => {})
    api<Team[]>('/teams').then(setTeams).catch(() => {})
  }, [])
  useEffect(() => { api<IncidentType[]>('/incident-types').then(setTypes).catch(() => {}) }, [])

  const { connected } = useEvents(token, (e) => {
    const d = e.data
    switch (e.type) {
      case 'incident.new':
        setIncidents((l) => [d, ...l.filter((x) => x.id !== d.id)]); setAlertInc(d); beep(); break
      case 'incident.updated':
        setIncidents((l) => active(d.status) ? (l.some((x) => x.id === d.id) ? l.map((x) => (x.id === d.id ? d : x)) : [d, ...l]) : l.filter((x) => x.id !== d.id)); break
      case 'incident.moved':
        setIncidents((l) => l.map((x) => (x.id === d.id ? { ...x, lat: d.lat, lng: d.lng, accuracyM: d.accuracyM } : x))); break
      case 'stream.ready': setIncidents((l) => l.map((x) => (x.id === d.id ? { ...x, streamActive: true } : x))); break
      case 'stream.ended': setIncidents((l) => l.map((x) => (x.id === d.id ? { ...x, streamActive: false } : x))); break
      case 'team.status': case 'team.moved':
        setTeams((l) => (l.some((x) => x.id === d.id) ? l.map((x) => (x.id === d.id ? d : x)) : [...l, d])); break
    }
  }, reload)

  return { incidents, teams, types, alertInc, dismissAlert: () => setAlertInc(null), connected, reload }
}
