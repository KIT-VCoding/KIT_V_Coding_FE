import { Navigate, Route, Routes } from 'react-router-dom'
import RequireAuth from '../features/auth/ui/RequireAuth'
import HomePage from '../pages/home/HomePage'
import LoginPage from '../pages/auth/LoginPage'
import SignupPage from '../pages/auth/SignupPage'
import UpdatesPage from '../pages/updates/UpdatesPage'
import WorkspacePage from '../pages/workspace/WorkspacePage'
import Layout from './Layout'
import PublicLayout from './PublicLayout'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/updates" element={<UpdatesPage />} />
          <Route path="/sessions/:sessionId" element={<WorkspacePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
