import { createContext } from 'react'
import type { AuthUserDto, RegisterRequest } from '../../../shared/types/auth'

export interface AuthContextValue {
  user: AuthUserDto | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: RegisterRequest) => Promise<{ needsLogin: boolean }>
  logout: () => Promise<void>
  /** 토큰이 있고 `/api/auth/me` 성공이면 `true`, 없거나 실패면 `false` */
  refreshUser: () => Promise<boolean>
  /** URL 등에서 받은 JWT 저장 후 `/api/auth/me`로 사용자 반영 (카카오 콜백 등) */
  signInWithAccessToken: (token: string) => Promise<boolean>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
