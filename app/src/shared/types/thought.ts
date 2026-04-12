export type ThoughtNodeType = 'QUESTION' | 'AI_ANSWER' | 'REVISION' | 'INSIGHT'

export interface SessionDto {
  id: number
  title: string
  createdAt: string
  updatedAt: string
  nodeCount: number
  questionCount: number
  hasInsight: boolean
  /** 세션 소유자(로그인 사용자 id). 백엔드가 내려주면 목록·접근 시 사용자별로 필터합니다. */
  userId?: number | null
}

export interface ThoughtNodeDto {
  id: number
  sessionId?: number
  parentNodeId: number | null
  nodeType: ThoughtNodeType
  nodeTypeLabel?: string
  content: string
  summary: string
  depth?: number
  createdAt: string
  children?: ThoughtNodeDto[]
}

/** 루트 질문은 보통 `null`(또는 BE 명세대로). `0`은 일부 BE에서 “id=0인 부모”로 해석되어 404가 납니다. */
export interface PostNodePayload {
  content: string
  parentNodeId: number | null
  nodeType: 'QUESTION' | 'REVISION'
}

export interface PostNodeResponse {
  questionNode: ThoughtNodeDto
  answerNode: ThoughtNodeDto
}

export interface PostInsightResponse {
  insightNode: ThoughtNodeDto
}

/** POST `/api/sessions/{sessionId}/portfolio-report` 200 응답 */
export interface PortfolioReportDto {
  reportTitle: string
  learningTopic: string
  initialQuestion: string
  coreExplorationProcess: string
  understandingTurningPoint: string
  revisedUnderstanding: string
  finalSummary: string
  unresolvedConcepts: string[]
  nextLearningQuestions: string[]
  oneLineReflection: string
}
