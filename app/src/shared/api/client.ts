import { getAccessToken } from '../lib/authStorage'

/** 팀에서 제공하는 백엔드 베이스 URL만 사용합니다 (`VITE_API_BASE_URL`). */
const API_PREFIX = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

if (import.meta.env.DEV && !API_PREFIX) {
  console.warn(
    '[api] VITE_API_BASE_URL이 비어 있으면 `/api` 요청이 Vite(5173)로 갑니다. app/.env를 확인하세요.',
  )
}

export class ApiError extends Error {
  override readonly name = 'ApiError'

  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(message)
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}

/** Spring / Problem+JSON 등에서 사람이 읽을 메시지 추출 */
export function extractErrorTextFromBody(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return undefined
  const o = body as Record<string, unknown>
  for (const key of ['message', 'detail', 'error_description', 'title'] as const) {
    const v = o[key]
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  if (typeof o.error === 'string' && o.error.trim() && o.error !== 'Bad Request') return o.error.trim()
  if (o.errors && typeof o.errors === 'object') {
    const errs = o.errors as Record<string, unknown>
    for (const v of Object.values(errs)) {
      if (typeof v === 'string' && v.trim()) return v
      if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') return v[0]
    }
  }
  return undefined
}

export function readApiMessage(e: unknown): string | undefined {
  if (!isApiError(e)) return undefined
  return extractErrorTextFromBody(e.body)
}

export function isRelativeApiPath(): boolean {
  return !API_PREFIX
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return { message: text }
  }
}

function messageFromBody(body: unknown, fallback: string): string {
  return extractErrorTextFromBody(body) ?? fallback
}

export type ApiFetchOptions = RequestInit & {
  /** true면 Authorization 헤더를 붙이지 않음(로그인 직전 등) */
  skipAuth?: boolean
}

export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { skipAuth, ...init } = options
  const p = path.startsWith('/') ? path : `/${path}`
  const url = API_PREFIX ? `${API_PREFIX}${p}` : p
  const headers = new Headers(init.headers)
  if (init.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!skipAuth) {
    const token = getAccessToken()
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }
  const res = await fetch(url, {
    ...init,
    headers,
  })
  const body = res.status === 204 ? null : await parseJsonSafe(res)
  if (!res.ok) {
    throw new ApiError(messageFromBody(body, `HTTP ${res.status}`), res.status, body)
  }
  return body as T
}
