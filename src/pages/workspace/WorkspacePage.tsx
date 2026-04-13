import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import ChatMarkdown from '../../features/thought-session/ui/ChatMarkdown'
import MindMapFlow from '../../features/thought-session/ui/MindMapFlow'
import {
  getNodeTree,
  getSession,
  isApiError,
  postInsight,
  postNode,
  postPortfolioReport,
  readApiMessage,
} from '../../shared/api/thoughtApi'
import { canAccessSession } from '../../shared/lib/sessionScope'
import type { PortfolioReportDto, SessionDto, ThoughtNodeDto } from '../../shared/types/thought'
import { formatDateTime } from '../../shared/lib/format'

const CHAT_INPUT_MIN_H = 36
const CHAT_INPUT_MAX_H = 220

/** 마인드맵 / 학습 회고 / 포트폴리오 상단 툴바 공통 */
const WORKSPACE_TOOLBAR_ROW =
  'mb-2 flex shrink-0 flex-col gap-2 border-b border-slate-200/80 pb-2 sm:min-h-0 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800'

const WORKSPACE_TOOLBAR_DESC = 'text-[14px] leading-relaxed text-slate-600 dark:text-slate-400'

const WORKSPACE_TOOLBAR_DESC_EMPHASIS = 'text-[14px] leading-relaxed text-slate-700 dark:text-slate-300'

const WORKSPACE_ACTION_BUTTON =
  'inline-flex min-h-[34px] min-w-[7rem] w-full max-w-full shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-purple-600 px-2 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:pointer-events-none disabled:opacity-50 sm:w-auto'

function WorkspaceToolbarActions({ children }: { children?: ReactNode }) {
  return (
    <div className="flex w-full shrink-0 justify-stretch sm:w-auto sm:justify-end">
      {children ?? <div className="min-h-[34px] min-w-[7rem] w-full shrink-0 sm:w-auto" aria-hidden />}
    </div>
  )
}

function IconSend({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 가로 한 줄 + 넘치면 스크롤 (탭·메뉴 너비와 무관하게 줄바꿈 없음) */
function OneLineDescription({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 w-full shrink-0 overflow-x-auto overscroll-x-contain">
      <p className={`whitespace-nowrap ${className}`}>{children}</p>
    </div>
  )
}

function findLastAiAnswerId(roots: ThoughtNodeDto[]): number | null {
  let best: number | null = null
  let bestTime = -1
  function walk(n: ThoughtNodeDto) {
    if (n.nodeType === 'AI_ANSWER') {
      const t = new Date(n.createdAt).getTime()
      if (t >= bestTime) {
        bestTime = t
        best = n.id
      }
    }
    for (const c of n.children ?? []) walk(c)
  }
  roots.forEach(walk)
  return best
}

function flattenInsights(roots: ThoughtNodeDto[]): ThoughtNodeDto[] {
  const out: ThoughtNodeDto[] = []
  function walk(n: ThoughtNodeDto) {
    if (n.nodeType === 'INSIGHT') out.push(n)
    for (const c of n.children ?? []) walk(c)
  }
  roots.forEach(walk)
  return out.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
}

type ChatRole = 'user' | 'assistant'

interface ChatMessage {
  id: string
  role: ChatRole
  nodeType?: string
  text: string
  summary?: string
  createdAt: string
}

export default function WorkspacePage() {
  const { user } = useAuth()
  const { sessionId } = useParams<{ sessionId: string }>()
  const id = Number(sessionId)

  const [session, setSession] = useState<SessionDto | null>(null)
  const [tree, setTree] = useState<ThoughtNodeDto[]>([])
  const [tab, setTab] = useState<'chat' | 'map' | 'insight' | 'portfolio'>('chat')
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const sendLockRef = useRef(false)
  const [branchMode, setBranchMode] = useState<'continue' | 'root'>('continue')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [pendingUserText, setPendingUserText] = useState<string | null>(null)
  const [insightLoading, setInsightLoading] = useState(false)
  const [portfolioReport, setPortfolioReport] = useState<PortfolioReportDto | null>(null)
  const [portfolioLoading, setPortfolioLoading] = useState(false)
  const [error, setError] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])

  useEffect(() => {
    if (!session) return
    const all: ThoughtNodeDto[] = []
    function collect(n: ThoughtNodeDto) {
      all.push(n)
      for (const c of n.children ?? []) collect(c)
    }
    tree.forEach(collect)
    all.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    const msgs: ChatMessage[] = []
    for (const n of all) {
      if (n.nodeType === 'QUESTION' || n.nodeType === 'REVISION') {
        msgs.push({
          id: `u-${n.id}`,
          role: 'user',
          nodeType: n.nodeType,
          text: n.content,
          createdAt: n.createdAt,
        })
      } else if (n.nodeType === 'AI_ANSWER') {
        msgs.push({
          id: `a-${n.id}`,
          role: 'assistant',
          nodeType: n.nodeType,
          text: n.content,
          summary: n.summary,
          createdAt: n.createdAt,
        })
      }
    }
    setMessages(msgs)
  }, [session, tree])

  const loadAll = useCallback(async () => {
    if (!Number.isFinite(id)) return
    const [s, t] = await Promise.all([getSession(id), getNodeTree(id)])
    if (!canAccessSession(s, user)) {
      setSession(null)
      setTree([])
      setError('이 세션에 접근할 권한이 없습니다.')
      return
    }
    setError('')
    setSession(s)
    setTree(Array.isArray(t) ? t : [])
  }, [id, user])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError('')
      try {
        await loadAll()
      } catch (e: unknown) {
        if (!cancelled) {
          setError(
            isApiError(e) && e.status === 404
              ? '세션을 찾을 수 없습니다.'
              : '데이터를 불러오지 못했습니다. VITE_API_BASE_URL과 백엔드를 확인해 주세요.',
          )
          setSession(null)
          setTree([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loadAll])

  useEffect(() => {
    setPortfolioReport(null)
  }, [id])

  const lastAiId = useMemo(() => findLastAiAnswerId(tree), [tree])
  const insights = useMemo(() => flattenInsights(tree), [tree])

  const syncChatInputHeight = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    const h = Math.min(Math.max(el.scrollHeight, CHAT_INPUT_MIN_H), CHAT_INPUT_MAX_H)
    el.style.height = `${h}px`
  }, [])

  useLayoutEffect(() => {
    syncChatInputHeight()
  }, [input, syncChatInputHeight])

  useEffect(() => {
    if (!sending && !pendingUserText) return
    const el = chatScrollRef.current
    if (!el) return
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    })
  }, [sending, pendingUserText])

  const submitMessage = useCallback(async () => {
    const text = input.trim()
    if (!text || !session || sendLockRef.current) return
    sendLockRef.current = true

    let parentNodeId: number | null = null
    let nodeType: 'QUESTION' | 'REVISION' = 'QUESTION'
    if (branchMode === 'continue' && lastAiId != null) {
      parentNodeId = lastAiId
      nodeType = 'REVISION'
    }

    setPendingUserText(text)
    setInput('')
    setSending(true)
    setError('')
    try {
      await postNode(session.id, { content: text, parentNodeId, nodeType })
      await loadAll()
    } catch (e: unknown) {
      setInput(text)
      if (isApiError(e) && e.status === 400) {
        setError(readApiMessage(e) ?? '요청 형식이 맞지 않습니다(400). 백엔드 검증 메시지를 확인해 주세요.')
      } else if (isApiError(e) && e.status === 404) {
        setError(
          readApiMessage(e) ??
            '요청을 찾을 수 없습니다. 세션·부모 노드·API 경로를 확인해 주세요.',
        )
      } else if (isApiError(e) && e.status === 500) {
        setError('백엔드에서 AI 응답 생성에 실패했습니다. 잠시 후 다시 시도하거나 담당자에게 문의해 주세요.')
      } else if (e instanceof Error) {
        setError(e.message)
      } else {
        setError('전송에 실패했습니다.')
      }
    } finally {
      sendLockRef.current = false
      setSending(false)
      setPendingUserText(null)
    }
  }, [branchMode, input, lastAiId, loadAll, session])

  function handleSend(e: FormEvent) {
    e.preventDefault()
    void submitMessage()
  }

  async function handleInsight() {
    if (!session) return
    setInsightLoading(true)
    setError('')
    try {
      await postInsight(session.id)
      await loadAll()
      setTab('insight')
    } catch (e: unknown) {
      if (isApiError(e) && e.status === 400) {
        const msg =
          e.body && typeof e.body === 'object' && 'message' in e.body
            ? String((e.body as { message: unknown }).message)
            : '인사이트를 만들 수 없습니다.'
        setError(msg)
      } else if (isApiError(e) && (e.status === 502 || e.status === 503 || e.status === 504)) {
        setError(
          '서버 응답이 너무 늦어 연결이 끊겼습니다(502·503·504). 인사이트 생성은 시간이 오래 걸릴 수 있어요. ' +
            '잠시 후 다시 눌러 보시고, 계속되면 백엔드·프록시의 타임아웃 설정을 늘려 달라고 팀에 전달해 주세요.',
        )
      } else if (isApiError(e) && e.status === 500) {
        setError(
          readApiMessage(e) ??
            '인사이트 생성 중 서버 오류가 났습니다. 잠시 후 다시 시도해 주세요.',
        )
      } else if (e instanceof Error) {
        setError(e.message)
      } else {
        setError('인사이트 생성에 실패했습니다.')
      }
    } finally {
      setInsightLoading(false)
    }
  }

  async function handlePortfolioReport() {
    if (!session) return
    setPortfolioLoading(true)
    setError('')
    try {
      const r = await postPortfolioReport(session.id)
      setPortfolioReport(r)
      setTab('portfolio')
    } catch (e: unknown) {
      if (isApiError(e) && e.status === 400) {
        setError(
          readApiMessage(e) ??
            '질문 노드가 없거나 요청 본문(JSON)이 올바르지 않습니다. 채팅에서 질문을 남긴 뒤 다시 시도해 주세요.',
        )
      } else if (isApiError(e) && e.status === 404) {
        setError(readApiMessage(e) ?? '세션을 찾을 수 없습니다.')
      } else if (isApiError(e) && (e.status === 502 || e.status === 503 || e.status === 504)) {
        setError(
          '서버 응답이 너무 늦어 연결이 끊겼습니다(502·503·504). 보고서 생성은 시간이 걸릴 수 있어요. 잠시 후 다시 시도해 주세요.',
        )
      } else if (isApiError(e) && e.status === 500) {
        setError(
          readApiMessage(e) ??
            '보고서 생성 중 서버 오류(AI 등)가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        )
      } else if (e instanceof Error) {
        setError(e.message)
      } else {
        setError('포트폴리오 보고서를 만들지 못했습니다.')
      }
    } finally {
      setPortfolioLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="px-4 py-3">
        <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400">불러오는 중…</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="px-4 py-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-md dark:border-neutral-800 dark:bg-[#1c1c1c]">
          <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
            {error || '세션을 찾을 수 없습니다.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-xl bg-purple-600 px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-purple-700"
          >
            홈으로
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-2 bg-white dark:bg-[#141414]">
      <div className="shrink-0 border-b border-slate-200/80 bg-white px-4 pb-3 pt-3 dark:border-neutral-800 dark:bg-[#141414]">
        <div className="min-w-0">
          <Link
            to="/"
            className="inline-block text-xs font-semibold text-purple-700 hover:text-purple-900 hover:underline dark:text-purple-400 dark:hover:text-purple-200"
          >
            ← 세션 목록
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {session.title}
          </h1>
          <div className="mt-1 flex min-w-0 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              생성 {formatDateTime(session.createdAt)} · 노드 {session.nodeCount} · 질문 {session.questionCount}
              {session.hasInsight ? ' · 인사이트 있음' : ''}
            </p>
            <nav
              className="flex max-w-full shrink-0 justify-end overflow-x-auto overscroll-x-contain sm:max-w-none"
              aria-label="워크스페이스 보기 전환"
            >
              <div
                className="inline-flex shrink-0 flex-nowrap items-center gap-x-2 text-sm leading-relaxed sm:gap-x-2.5"
                role="tablist"
              >
                {(
                  [
                    { id: 'chat' as const, label: '채팅' },
                    { id: 'map' as const, label: '마인드맵' },
                    { id: 'insight' as const, label: '학습 회고' },
                    { id: 'portfolio' as const, label: '포트폴리오' },
                  ] as const
                ).map((t, i) => {
                  const active = tab === t.id
                  return (
                    <Fragment key={t.id}>
                      {i > 0 ? (
                        <span className="select-none text-slate-400 dark:text-slate-500" aria-hidden>
                          ·
                        </span>
                      ) : null}
                      <button
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTab(t.id)}
                        className={`shrink-0 whitespace-nowrap border-b-2 border-transparent pb-0.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500 ${
                          active
                            ? 'border-purple-600 font-medium text-slate-900 dark:border-purple-400 dark:text-slate-100'
                            : 'text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    </Fragment>
                  )
                })}
              </div>
            </nav>
          </div>
        </div>
      </div>

      {error ? (
        <p className="shrink-0 rounded-xl border border-rose-200 bg-rose-50/95 px-4 py-4 text-base leading-relaxed text-rose-900 shadow-sm dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100">
          {error}
        </p>
      ) : null}

      {tab === 'chat' ? (
        <section className="grid min-h-0 w-full min-w-0 flex-1 grid-cols-1 gap-0 overflow-hidden xl:grid-cols-[minmax(220px,280px)_minmax(0,1fr)] xl:items-stretch xl:gap-0">
          <aside className="order-2 flex min-h-0 flex-col overflow-hidden border-slate-200/80 bg-white px-4 pb-4 pt-2 dark:border-neutral-800 dark:bg-[#141414] xl:order-1 xl:border-r">
            <div className="min-w-0 shrink-0">
              <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">학습 회고 인사이트</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
                {insights.length > 0
                  ? '세션당 한 번 정리한 요약입니다. 전문은 학습 회고 탭에서 볼 수 있어요.'
                  : '질문이 하나 이상이면 세션 흐름을 AI가 한 번 정리합니다. 같은 세션에서 반복 생성할 필요는 없어요.'}
              </p>
            </div>
            {insights.length === 0 ? (
              <p className="mt-4 shrink-0 text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
                아직 인사이트가 없습니다. 질문을 남긴 뒤 학습 회고 탭에서 생성해 보세요.
              </p>
            ) : (
              <ul className="scrollbar-chat mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-y-contain text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {insights.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-neutral-700 dark:bg-[#1c1c1c]"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">{n.summary}</span>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <div className="order-1 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white dark:bg-[#141414] xl:order-2">
            <div
              ref={chatScrollRef}
              className="scrollbar-chat min-h-0 flex-1 space-y-10 overflow-y-auto overscroll-y-contain bg-white px-4 py-3 sm:py-4 dark:bg-[#141414]"
            >
              {messages.length === 0 && !pendingUserText ? (
                <OneLineDescription className="text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
                  아래 입력란에서 질문이나 이해를 수정·심화하면, AI가 소크라테스식으로 답합니다. 답변의 요약은 마인드맵 노드 라벨로도 쓰입니다.
                </OneLineDescription>
              ) : null}
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[min(100%,34rem)] rounded-2xl rounded-br-md bg-slate-100 px-4 py-2.5 dark:bg-[#2a2a2a]">
                      <p className="whitespace-pre-wrap text-right text-base leading-relaxed text-slate-800 dark:text-slate-200">
                        {m.text}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="w-full min-w-0">
                    {m.summary ? (
                      <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">요약 · {m.summary}</p>
                    ) : null}
                    <div className="w-full max-w-[min(100%,52rem)] xl:max-w-[min(100%,68rem)]">
                      <ChatMarkdown text={m.text} />
                    </div>
                  </div>
                ),
              )}
              {pendingUserText ? (
                <div className="flex justify-end">
                  <div className="max-w-[min(100%,34rem)] rounded-2xl rounded-br-md bg-slate-100 px-4 py-2.5 dark:bg-[#2a2a2a]">
                    <p className="whitespace-pre-wrap text-right text-base leading-relaxed text-slate-800 dark:text-slate-200">
                      {pendingUserText}
                    </p>
                  </div>
                </div>
              ) : null}
              {sending ? (
                <div
                  className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-3 dark:border-neutral-700 dark:bg-[#1c1c1c]"
                  role="status"
                  aria-live="polite"
                  aria-busy="true"
                >
                  <span
                    className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-purple-500 border-t-transparent dark:border-purple-400"
                    aria-hidden
                  />
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    답변을 생성하는 중입니다…
                  </span>
                </div>
              ) : null}
            </div>
            <form
              onSubmit={handleSend}
              className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-1.5 sm:py-2 dark:border-neutral-800 dark:bg-[#141414]"
            >
              <div className="mb-1.5 flex flex-col gap-1.5 text-sm leading-snug text-slate-800 sm:flex-row sm:flex-wrap sm:gap-3 dark:text-slate-200">
                <label className="inline-flex cursor-pointer items-center gap-2.5">
                  <input
                    type="radio"
                    name="branch"
                    checked={branchMode === 'continue'}
                    onChange={() => setBranchMode('continue')}
                    className="h-4 w-4 accent-purple-600"
                  />
                  이어서 탐구 (마지막 AI 답변 아래)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2.5">
                  <input
                    type="radio"
                    name="branch"
                    checked={branchMode === 'root'}
                    onChange={() => setBranchMode('root')}
                    className="h-4 w-4 accent-purple-600"
                  />
                  새 뿌리 질문
                </label>
              </div>
              <p className="mb-1 text-[13px] leading-snug text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-600 dark:text-slate-300">이어서 탐구</span>는 마지막 AI 답변
                아래에 이어 붙습니다(추가 질문·이해 수정).{' '}
                <span className="font-medium text-slate-600 dark:text-slate-300">새 뿌리 질문</span>은 맨 위 줄기에서
                새 질문으로 따로 시작합니다.
              </p>
              <div className="flex items-end gap-0.5 rounded-xl border border-slate-300 bg-white pr-0.5 pb-0.5 dark:border-neutral-700 dark:bg-[#1c1c1c]">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={1}
                  placeholder="질문 또는 이해를 수정·심화한 내용을 입력하세요."
                  style={{ minHeight: CHAT_INPUT_MIN_H }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void submitMessage()
                    }
                  }}
                  className="scrollbar-chat max-h-[220px] min-h-0 flex-1 resize-none overflow-y-auto bg-transparent py-1.5 pl-3 pr-1 text-base leading-snug text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-neutral-500"
                />
                <button
                  type="button"
                  aria-label={sending ? '전송 중' : '보내기'}
                  disabled={sending || !input.trim()}
                  onClick={() => void submitMessage()}
                  className="mb-0 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-purple-600 transition hover:bg-purple-50 disabled:pointer-events-none disabled:opacity-40 dark:text-purple-400 dark:hover:bg-neutral-800"
                >
                  <IconSend className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : null}

      {tab === 'map' ? (
        <section className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-white px-4 py-2 dark:bg-[#141414]">
          <div className={WORKSPACE_TOOLBAR_ROW}>
            <div className="min-w-0 flex-1">
              <p className={WORKSPACE_TOOLBAR_DESC}>
                질문·답변·수정 노드가 트리로 배치됩니다. 드래그로 화면을 옮기고, 우측 컨트롤로 확대·축소할 수
                있습니다.
              </p>
            </div>
            <WorkspaceToolbarActions />
          </div>
          <div className="scrollbar-chat min-h-0 w-full flex-1 overflow-y-auto overscroll-y-contain">
            <MindMapFlow treeRoots={tree} />
          </div>
        </section>
      ) : null}

      {tab === 'insight' ? (
        <section className="scrollbar-chat flex min-h-0 w-full min-w-0 flex-1 flex-col space-y-4 overflow-y-auto overscroll-y-contain bg-white px-4 py-2 dark:bg-[#141414]">
          <div className={WORKSPACE_TOOLBAR_ROW}>
            <div className="min-w-0 flex-1">
              <p className={WORKSPACE_TOOLBAR_DESC_EMPHASIS}>
                {insights.length > 0
                  ? '세션 전체를 바탕으로 한 회고 인사이트입니다. 마인드맵에는 요약이 노드 라벨로도 표시됩니다.'
                  : '세션당 한 번 생성하면 됩니다. 질문·답변 흐름이 바뀌지 않았다면 같은 내용에 가깝게 반복 생성될 수 있어요.'}
              </p>
            </div>
            <WorkspaceToolbarActions>
              {insights.length === 0 ? (
                <button
                  type="button"
                  onClick={() => void handleInsight()}
                  disabled={insightLoading || session.questionCount < 1}
                  className={WORKSPACE_ACTION_BUTTON}
                >
                  {insightLoading ? '생성 중…' : '인사이트 생성'}
                </button>
              ) : null}
            </WorkspaceToolbarActions>
          </div>
          {insights.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200/80 bg-slate-50 px-6 py-12 text-center text-base leading-relaxed text-slate-600 dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-400">
              인사이트가 없습니다. 질문을 남긴 뒤 위 버튼으로 한 번만 생성해 보세요. 채팅 탭 왼쪽에서도 같은
              생성을 할 수 있어요.
            </p>
          ) : (
            <ul className="space-y-4">
              {insights.map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#1c1c1c]"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    요약 (마인드맵 라벨)
                  </p>
                  <p className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-white">{n.summary}</p>
                  <p className="mt-5 whitespace-pre-wrap text-base leading-[1.7] text-slate-800 dark:text-slate-200">
                    {n.content}
                  </p>
                  <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">{formatDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === 'portfolio' ? (
        <section className="scrollbar-chat flex min-h-0 w-full min-w-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-y-contain bg-white px-4 py-2 dark:bg-[#141414]">
          <div className={WORKSPACE_TOOLBAR_ROW}>
            <div className="min-w-0 flex-1">
              {!portfolioReport ? (
                <p className={WORKSPACE_TOOLBAR_DESC_EMPHASIS}>
                  저장된 학습 노드·질문·답변을 바탕으로 한 학습 포트폴리오 보고서입니다. 생성에는 AI 처리 시간이
                  걸릴 수 있습니다.
                </p>
              ) : null}
            </div>
            <WorkspaceToolbarActions>
              <button
                type="button"
                onClick={() => void handlePortfolioReport()}
                disabled={portfolioLoading || session.questionCount < 1}
                className={WORKSPACE_ACTION_BUTTON}
              >
                {portfolioLoading ? '생성 중…' : portfolioReport ? '보고서 다시 생성' : '보고서 생성'}
              </button>
            </WorkspaceToolbarActions>
          </div>

          {!portfolioReport && !portfolioLoading ? (
            <p className="rounded-xl border border-dashed border-slate-200/80 bg-slate-50 px-6 py-12 text-center text-base leading-relaxed text-slate-600 dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-400">
              아직 보고서가 없습니다. 질문을 하나 이상 남긴 뒤 위 버튼으로 생성해 보세요.
            </p>
          ) : null}

          {portfolioLoading && !portfolioReport ? (
            <div
              className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50 px-5 py-4 dark:border-neutral-700 dark:bg-[#1c1c1c]"
              role="status"
              aria-live="polite"
              aria-busy="true"
            >
              <span
                className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-purple-500 border-t-transparent dark:border-purple-400"
                aria-hidden
              />
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                포트폴리오 보고서를 만드는 중입니다…
              </span>
            </div>
          ) : null}

          {portfolioReport ? (
            <article className="mx-auto w-full max-w-4xl space-y-5 pb-8">
              <header className="border-b border-slate-200 pb-5 dark:border-neutral-800">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {portfolioReport.reportTitle || '학습 포트폴리오 보고서'}
                </h2>
              </header>

              <section className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  개요
                </h3>
                <dl className="mt-4 space-y-4">
                  <div>
                    <dt className="text-sm font-semibold text-slate-800 dark:text-slate-200">학습 주제</dt>
                    <dd className="mt-1 text-base leading-relaxed text-slate-700 dark:text-slate-300">
                      {portfolioReport.learningTopic ? (
                        <ChatMarkdown text={portfolioReport.learningTopic} />
                      ) : (
                        <span className="text-slate-500 dark:text-slate-500">—</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold text-slate-800 dark:text-slate-200">시작 질문</dt>
                    <dd className="mt-1 text-base leading-relaxed text-slate-700 dark:text-slate-300">
                      {portfolioReport.initialQuestion ? (
                        <ChatMarkdown text={portfolioReport.initialQuestion} />
                      ) : (
                        <span className="text-slate-500 dark:text-slate-500">—</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  핵심 탐구 과정
                </h3>
                <div className="mt-4 text-base leading-[1.7] text-slate-800 dark:text-slate-200">
                  {portfolioReport.coreExplorationProcess ? (
                    <ChatMarkdown text={portfolioReport.coreExplorationProcess} />
                  ) : (
                    <p className="text-slate-500 dark:text-slate-500">—</p>
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  이해의 전환
                </h3>
                <div className="mt-4 space-y-5">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">전환점</p>
                    <div className="mt-2 text-base leading-[1.7] text-slate-800 dark:text-slate-200">
                      {portfolioReport.understandingTurningPoint ? (
                        <ChatMarkdown text={portfolioReport.understandingTurningPoint} />
                      ) : (
                        <p className="text-slate-500 dark:text-slate-500">—</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">수정·심화된 이해</p>
                    <div className="mt-2 text-base leading-[1.7] text-slate-800 dark:text-slate-200">
                      {portfolioReport.revisedUnderstanding ? (
                        <ChatMarkdown text={portfolioReport.revisedUnderstanding} />
                      ) : (
                        <p className="text-slate-500 dark:text-slate-500">—</p>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  최종 정리
                </h3>
                <div className="mt-4 text-base leading-[1.7] text-slate-800 dark:text-slate-200">
                  {portfolioReport.finalSummary ? (
                    <ChatMarkdown text={portfolioReport.finalSummary} />
                  ) : (
                    <p className="text-slate-500 dark:text-slate-500">—</p>
                  )}
                </div>
              </section>

              <section className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    아직 어려운 개념
                  </h3>
                  {portfolioReport.unresolvedConcepts.length > 0 ? (
                    <ul className="mt-4 list-outside list-disc space-y-2 pl-5 text-base leading-relaxed text-slate-800 marker:text-teal-600 dark:text-slate-200 dark:marker:text-teal-400">
                      {portfolioReport.unresolvedConcepts.map((item, i) => (
                        <li key={`u-${i}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-slate-500 dark:text-slate-500">없음</p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-5 dark:border-neutral-800 dark:bg-[#1c1c1c]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    다음에 물어볼 질문
                  </h3>
                  {portfolioReport.nextLearningQuestions.length > 0 ? (
                    <ul className="mt-4 list-outside list-disc space-y-2 pl-5 text-base leading-relaxed text-slate-800 marker:text-teal-600 dark:text-slate-200 dark:marker:text-teal-400">
                      {portfolioReport.nextLearningQuestions.map((item, i) => (
                        <li key={`n-${i}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-slate-500 dark:text-slate-500">없음</p>
                  )}
                </div>
              </section>

              {portfolioReport.oneLineReflection ? (
                <footer className="rounded-xl border border-purple-200/80 bg-purple-50/90 px-6 py-5 dark:border-purple-900/50 dark:bg-purple-950/35">
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    한 줄 회고
                  </p>
                  <p className="mt-3 text-lg font-medium italic leading-snug text-purple-950 dark:text-purple-100">
                    {portfolioReport.oneLineReflection}
                  </p>
                </footer>
              ) : null}
            </article>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
