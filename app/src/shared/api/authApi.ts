import { clearAccessToken, setAccessToken } from '../lib/authStorage'
import type { AuthUserDto, LoginRequest, RegisterRequest } from '../types/auth'
import { apiFetch } from './client'

function extractAccessToken(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const o = body as Record<string, unknown>
  if (typeof o.accessToken === 'string') return o.accessToken
  if (typeof o.token === 'string') return o.token
  if (typeof o.access_token === 'string') return o.access_token
  return null
}

/** GET /api/auth/me — JWT Bearer */
export function getMe(): Promise<AuthUserDto> {
  return apiFetch<AuthUserDto>('/api/auth/me')
}

/** POST /api/auth/login — { email, password } → { accessToken } */
export async function login(payload: LoginRequest): Promise<AuthUserDto> {
  const body = await apiFetch<unknown>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
  const token = extractAccessToken(body)
  if (token) setAccessToken(token)
  return getMe()
}

/** POST /api/auth/signup — { name, email, password } → { accessToken } */
export async function signup(payload: RegisterRequest): Promise<{ user: AuthUserDto | null }> {
  const body = await apiFetch<unknown>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
  const token = extractAccessToken(body)
  if (token) {
    setAccessToken(token)
    const user = await getMe()
    return { user }
  }
  return { user: null }
}

export async function logout(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' })
  } catch {
    // ignore
  } finally {
    clearAccessToken()
  }
}
