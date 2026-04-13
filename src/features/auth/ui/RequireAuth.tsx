import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AUTH_REQUIRED } from '../../../shared/constants/authFeatureFlags'
import { useAuth } from '../model/useAuth'

export default function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (!AUTH_REQUIRED) {
    return <Outlet />
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4 text-base text-slate-600">
        불러오는 중…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
