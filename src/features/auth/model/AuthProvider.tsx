import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../../../shared/api/authApi'
import { AUTH_REQUIRED } from '../../../shared/constants/authFeatureFlags'
import { clearAccessToken, getAccessToken, setAccessToken } from '../../../shared/lib/authStorage'
import type { AuthUserDto, RegisterRequest } from '../../../shared/types/auth'
import { AuthContext } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async (): Promise<boolean> => {
    if (!getAccessToken()) {
      setUser(null)
      return false
    }
    try {
      const u = await authApi.getMe()
      setUser(u)
      return true
    } catch {
      clearAccessToken()
      setUser(null)
      return false
    }
  }, [])

  const signInWithAccessToken = useCallback(async (raw: string): Promise<boolean> => {
    const token = raw.trim()
    if (!token) {
      setUser(null)
      return false
    }
    setAccessToken(token)
    try {
      const u = await authApi.getMe()
      setUser(u)
      return true
    } catch {
      clearAccessToken()
      setUser(null)
      if (import.meta.env.DEV) {
        console.warn('[auth] signInWithAccessToken: /api/auth/me 실패 — 토큰·CORS·API 베이스 URL 확인')
      }
      return false
    }
  }, [])

  useEffect(() => {
    if (!AUTH_REQUIRED) {
      setUser(null)
      setLoading(false)
      return
    }
    let cancelled = false
    void (async () => {
      await refreshUser()
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [refreshUser])

  const login = useCallback(async (email: string, password: string) => {
    const u = await authApi.login({ email, password })
    setUser(u)
  }, [])

  const register = useCallback(async (payload: RegisterRequest) => {
    const { user: u } = await authApi.signup(payload)
    if (u) {
      setUser(u)
      return { needsLogin: false }
    }
    return { needsLogin: true }
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
      signInWithAccessToken,
    }),
    [user, loading, login, register, logout, refreshUser, signInWithAccessToken],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
