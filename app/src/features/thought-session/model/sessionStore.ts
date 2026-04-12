const STORAGE_KEY_PREFIX = 'thought-trace-sessions-v1'

/** 로그인 사용자별로 로컬 기록 키를 나눕니다. `null`이면 비로그인·레거시와 동일한 기본 키입니다. */
export function thoughtTraceSessionsStorageKey(userId: string | null): string {
  if (userId != null && userId !== '') {
    return `${STORAGE_KEY_PREFIX}:user:${userId}`
  }
  return STORAGE_KEY_PREFIX
}

export interface StoredSession {
  id: string
  title: string
  initialThought: string
  questionReason: string
  aiAnswer: string
  adoptedPoints: string
  refutedPoints: string
  finalThought: string
  createdAt: string
  updatedAt: string
}

export interface CreateSessionPayload {
  title: string
  initialThought: string
  questionReason: string
  aiAnswer: string
  adoptedPoints: string
  refutedPoints: string
  finalThought: string
}

function parseStoredSessions(value: string | null): StoredSession[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? (parsed as StoredSession[]) : []
  } catch {
    return []
  }
}

export function getSessions(userId: string | null): StoredSession[] {
  const key = thoughtTraceSessionsStorageKey(userId)
  return parseStoredSessions(window.localStorage.getItem(key))
}

export function getSessionById(
  sessionId: string | undefined,
  userId: string | null,
): StoredSession | null {
  if (sessionId === undefined) return null
  return getSessions(userId).find((session) => session.id === sessionId) ?? null
}

export function createSession(payload: CreateSessionPayload, userId: string | null): StoredSession {
  const now = new Date().toISOString()
  const session: StoredSession = {
    id: crypto.randomUUID(),
    title: payload.title.trim(),
    initialThought: payload.initialThought.trim(),
    questionReason: payload.questionReason.trim(),
    aiAnswer: payload.aiAnswer.trim(),
    adoptedPoints: payload.adoptedPoints.trim(),
    refutedPoints: payload.refutedPoints.trim(),
    finalThought: payload.finalThought.trim(),
    createdAt: now,
    updatedAt: now,
  }

  const key = thoughtTraceSessionsStorageKey(userId)
  const sessions = getSessions(userId)
  const next = [session, ...sessions]
  window.localStorage.setItem(key, JSON.stringify(next))
  return session
}

export function deleteSession(sessionId: string, userId: string | null): void {
  const key = thoughtTraceSessionsStorageKey(userId)
  const next = getSessions(userId).filter((session) => session.id !== sessionId)
  window.localStorage.setItem(key, JSON.stringify(next))
}
