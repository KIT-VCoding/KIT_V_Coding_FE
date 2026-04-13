import type {
  PortfolioReportDto,
  PostInsightResponse,
  PostNodePayload,
  PostNodeResponse,
  SessionDto,
  ThoughtNodeDto,
} from '../types/thought'
import { apiFetch, isApiError } from './client'

export {
  ApiError,
  extractErrorTextFromBody,
  isApiError,
  isRelativeApiPath,
  readApiMessage,
} from './client'

function parseFiniteNumber(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && /^\d+$/.test(v)) return Number(v)
  return undefined
}

function pickSessionUserId(o: Record<string, unknown>): number | undefined {
  for (const key of ['userId', 'user_id', 'ownerId', 'owner_id'] as const) {
    const n = parseFiniteNumber(o[key])
    if (n != null) return n
  }
  return undefined
}

/** 백엔드가 camelCase / snake_case / 소유자 필드명을 섞어 써도 동일한 SessionDto로 맞춥니다. */
export function normalizeSessionDto(raw: unknown): SessionDto {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid session payload')
  }
  const o = raw as Record<string, unknown>
  const id = parseFiniteNumber(o.id)
  if (id == null) {
    throw new Error('Invalid session id')
  }
  const title = o.title != null ? String(o.title) : ''
  const createdAt = String(o.createdAt ?? o.created_at ?? '')
  const updatedAt = String(o.updatedAt ?? o.updated_at ?? '')
  const nodeCount = parseFiniteNumber(o.nodeCount ?? o.node_count) ?? 0
  const questionCount = parseFiniteNumber(o.questionCount ?? o.question_count) ?? 0
  const hasInsight = Boolean(o.hasInsight ?? o.has_insight ?? false)
  const userId = pickSessionUserId(o)
  return {
    id,
    title,
    createdAt,
    updatedAt,
    nodeCount,
    questionCount,
    hasInsight,
    ...(userId != null ? { userId } : {}),
  }
}

export async function listSessions(): Promise<SessionDto[]> {
  const raw = await apiFetch<unknown>('/api/sessions')
  if (!Array.isArray(raw)) return []
  return raw.map((item) => normalizeSessionDto(item))
}

export async function createSession(title: string): Promise<SessionDto> {
  const raw = await apiFetch<unknown>('/api/sessions', {
    method: 'POST',
    body: JSON.stringify({ title }),
  })
  return normalizeSessionDto(raw)
}

export async function getSession(id: number): Promise<SessionDto> {
  const raw = await apiFetch<unknown>(`/api/sessions/${id}`)
  return normalizeSessionDto(raw)
}

/** PATCH `/api/sessions/{id}` — 본문 `{ "title": "..." }`, 200 시 갱신된 세션 DTO */
export async function patchSessionTitle(id: number, title: string): Promise<SessionDto> {
  const raw = await apiFetch<unknown>(`/api/sessions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  })
  return normalizeSessionDto(raw)
}

export function deleteSession(id: number): Promise<null> {
  return apiFetch<null>(`/api/sessions/${id}`, { method: 'DELETE' })
}

export function postNode(sessionId: number, payload: PostNodePayload): Promise<PostNodeResponse> {
  // 루트 질문: 일부 Spring BE는 `parentNodeId: null` 대신 필드 생략을 기대해 400이 날 수 있음
  const { content, nodeType, parentNodeId } = payload
  const body =
    parentNodeId == null ? { content, nodeType } : { content, nodeType, parentNodeId }

  return apiFetch<PostNodeResponse>(`/api/sessions/${sessionId}/nodes`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function getNodeTree(sessionId: number): Promise<ThoughtNodeDto[]> {
  return apiFetch<ThoughtNodeDto[]>(`/api/sessions/${sessionId}/nodes/tree`)
}

function isRetriableGatewayError(e: unknown): boolean {
  return isApiError(e) && (e.status === 502 || e.status === 503 || e.status === 504)
}

/**
 * 인사이트 생성은 LLM 처리로 오래 걸려 504(게이트웨이 타임아웃)가 나기 쉽습니다.
 * 일시적 지연이면 재시도 한 번 더 합니다.
 */
export async function postInsight(sessionId: number): Promise<PostInsightResponse> {
  const path = `/api/sessions/${sessionId}/nodes/insight`
  const init = { method: 'POST' as const, body: JSON.stringify({}) }
  let last: unknown
  const maxAttempts = 2
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await apiFetch<PostInsightResponse>(path, init)
    } catch (e) {
      last = e
      if (attempt < maxAttempts - 1 && isRetriableGatewayError(e)) {
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)))
        continue
      }
      throw e
    }
  }
  throw last
}

function coercePortfolioReport(raw: unknown): PortfolioReportDto {
  if (!raw || typeof raw !== 'object') {
    throw new Error('포트폴리오 보고서 응답 형식이 올바르지 않습니다.')
  }
  const o = raw as Record<string, unknown>
  const str = (...keys: string[]) => {
    for (const k of keys) {
      const v = o[k]
      if (v != null && typeof v !== 'object') return String(v)
    }
    return ''
  }
  const strList = (...keys: string[]) => {
    for (const k of keys) {
      const v = o[k]
      if (Array.isArray(v)) return v.map((item) => String(item))
    }
    return []
  }
  return {
    reportTitle: str('reportTitle', 'report_title'),
    learningTopic: str('learningTopic', 'learning_topic'),
    initialQuestion: str('initialQuestion', 'initial_question'),
    coreExplorationProcess: str('coreExplorationProcess', 'core_exploration_process'),
    understandingTurningPoint: str('understandingTurningPoint', 'understanding_turning_point'),
    revisedUnderstanding: str('revisedUnderstanding', 'revised_understanding'),
    finalSummary: str('finalSummary', 'final_summary'),
    unresolvedConcepts: strList('unresolvedConcepts', 'unresolved_concepts'),
    nextLearningQuestions: strList('nextLearningQuestions', 'next_learning_questions'),
    oneLineReflection: str('oneLineReflection', 'one_line_reflection'),
  }
}

/**
 * 세션 로그 기반 학습 포트폴리오 보고서(JSON) 생성.
 * `analysisJson`에 `reportTitle` 등이 있으면 백엔드가 AI 호출을 건너뛸 수 있습니다.
 */
export async function postPortfolioReport(
  sessionId: number,
  options?: { analysisJson?: Record<string, unknown> },
): Promise<PortfolioReportDto> {
  const path = `/api/sessions/${sessionId}/portfolio-report`
  const analysisJson = options?.analysisJson
  const body =
    analysisJson != null && Object.keys(analysisJson).length > 0 ? { analysisJson } : {}
  const init = { method: 'POST' as const, body: JSON.stringify(body) }
  let last: unknown
  const maxAttempts = 2
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const raw = await apiFetch<unknown>(path, init)
      return coercePortfolioReport(raw)
    } catch (e) {
      last = e
      if (attempt < maxAttempts - 1 && isRetriableGatewayError(e)) {
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)))
        continue
      }
      throw e
    }
  }
  throw last
}
