import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Login from './pages/Login'
import ReporterPage from './pages/ReporterPage'
import TeamApp from './pages/TeamApp'
import OpsLayout from './pages/ops/OpsLayout'
import MapPage from './pages/ops/MapPage'
import { IncidentsPage, LogsPage, TeamsPage, TypesPage, UsersPage } from './pages/ops/Pages'

function AdminOnly({ children }: { children: JSX.Element }) {
  const { user } = useAuth()
  return user?.role === 'admin' ? children : <Navigate to="/ops" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<ReporterPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/team" element={<TeamApp />} />
          <Route path="/ops" element={<OpsLayout />}>
            <Route index element={<MapPage />} />
            <Route path="incidents" element={<IncidentsPage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="users" element={<AdminOnly><UsersPage /></AdminOnly>} />
            <Route path="types" element={<AdminOnly><TypesPage /></AdminOnly>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
