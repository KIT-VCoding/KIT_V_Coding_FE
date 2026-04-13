import { AUTH_REQUIRED } from '../constants/authFeatureFlags'
import type { AuthUserDto } from '../types/auth'
import type { SessionDto } from '../types/thought'

/**
 * 로그인한 경우, API가 세션에 `userId`(또는 `user_id` 등)를 내려주면 본인 세션만 남깁니다.
 * 응답에 소유자 필드가 하나도 없으면(레거시 BE) 그대로 두고 개발 시 경고만 냅니다.
 */
export function filterSessionsForLoginUser(
  sessions: SessionDto[],
  user: AuthUserDto | null,
): SessionDto[] {
  if (!AUTH_REQUIRED || user == null) return sessions
  const anyHasOwner = sessions.some((s) => s.userId != null)
  if (!anyHasOwner) {
    if (import.meta.env.DEV) {
      console.warn(
        '[sessions] 세션 DTO에 userId가 없습니다. 백엔드에서 세션 생성 시 로그인 사용자와 연결하고, 목록 응답에 userId(또는 user_id)를 포함하거나 GET /api/sessions를 JWT 기준으로 필터링해 주세요.',
      )
    }
    return sessions
  }
  return sessions.filter((s) => s.userId == null || s.userId === user.id)
}

export function canAccessSession(session: SessionDto, user: AuthUserDto | null): boolean {
  if (!AUTH_REQUIRED || user == null) return true
  if (session.userId == null) return true
  return session.userId === user.id
}
