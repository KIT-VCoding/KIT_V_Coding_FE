import { Navigate, Route, Routes } from 'react-router-dom'
import DashboardPage from '../../pages/dashboard/DashboardPage'
import SessionDetailPage from '../../pages/session-detail/SessionDetailPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/sessions/:sessionId" element={<SessionDetailPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
