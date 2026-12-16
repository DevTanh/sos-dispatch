export type Role = 'dispatcher' | 'team' | 'admin'

export interface User { id: number; username: string; fullName: string; role: Role; teamId: number | null; teamName?: string; active: boolean }
export interface Team {
  id: number; code: string; name: string; kind: string; status: 'available' | 'busy'
  lat: number | null; lng: number | null; lastSeen: string | null; online: boolean; active: boolean; distanceM?: number
}
export interface IncidentType { id: number; code: string; name: string; defaultPriority: number; active: boolean }
export interface Assignment {
  id: number; incidentId: number; teamId: number; teamName: string; status: string; note: string
  createdAt: string; updatedAt: string; incident?: Incident
}
export interface Incident {
  id: number; code: string; typeId: number | null; typeName: string; priority: number; status: string
  description: string; reporterName: string; reporterPhone: string; lat: number; lng: number; accuracyM: number
  duplicateOf: number | null; streamActive: boolean; createdAt: string; updatedAt: string
  verifiedAt: string | null; closedAt: string | null; assignments?: Assignment[]
}
export interface LogEntry {
  id: number; incidentId: number; incidentCode: string; actorType: string; actorName: string
  action: string; fromStatus: string; toStatus: string; note: string; createdAt: string
}
export interface AppConfig { mediaBase: string; iceServers: RTCIceServer[]; goongMapTilesKey: string; heartbeatSec: number }
export interface CreateResult { id: number; code: string; publishToken: string; mediaPath: string; duplicate: boolean }
export interface TrackView { code: string; status: string; createdAt: string; assignments: { teamName: string; status: string }[] }

export const INCIDENT_STATUS: Record<string, string> = {
  new: 'Mới', verified: 'Đã xác minh', dispatched: 'Đã điều động', in_progress: 'Đang xử lý', closed: 'Đã đóng', false_alarm: 'Báo sai',
}
export const ASSIGNMENT_STATUS: Record<string, string> = {
  assigned: 'Đã giao', accepted: 'Đã nhận', en_route: 'Đang di chuyển', arrived: 'Đã đến nơi', working: 'Đang xử lý', completed: 'Hoàn thành', rejected: 'Từ chối',
}
export const PRIORITY: Record<number, string> = { 1: 'Thấp', 2: 'Trung bình', 3: 'Khẩn cấp' }
export const ROLE_LABEL: Record<string, string> = { admin: 'Quản trị viên', dispatcher: 'Cán bộ trực ban', team: 'Đội xử lý hiện trường' }
