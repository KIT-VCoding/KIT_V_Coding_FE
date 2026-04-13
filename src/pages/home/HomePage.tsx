import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import {
  createSession,
  deleteSession,
  isApiError,
  isRelativeApiPath,
  listSessions,
  patchSessionTitle,
  readApiMessage,
} from '../../shared/api/thoughtApi'
import { filterSessionsForLoginUser } from '../../shared/lib/sessionScope'
import type { SessionDto } from '../../shared/types/thought'
import { formatDateTime } from '../../shared/lib/format'

function sessionListErrorMessage(err: unknown): string {
  const base =
    '세션 목록을 불러오지 못했습니다. 백엔드 주소(`VITE_API_BASE_URL`) 또는 `VITE_DEV_PROXY_TARGET` 설정과 서버 실행 여부를 확인해 주세요.'
  if (isApiError(err) && err.status === 404 && isRelativeApiPath()) {
    return `${base} (지금은 /api 요청이 프론트 dev 서버로만 가서 404가 난 경우가 많습니다.)`
  }
  return base
}

function IconPencil({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 20h9" strokeLinecap="round" />
      <path
        d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconTrash({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" strokeLinecap="round" />
      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </svg>
  )
}

function IconSend({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const HOME_SESSION_INPUT_MIN_H = 36

function createSessionErrorMessage(err: unknown): string {
  if (isApiError(err) && err.status === 404 && isRelativeApiPath()) {
    return (
      '404: API에 닿지 못했습니다. `app/.env`에 `VITE_API_BASE_URL`(백엔드 전체 URL)을 넣거나, ' +
      '`VITE_DEV_PROXY_TARGET`(예: http://localhost:8080)만 넣고 **yarn dev를 다시 실행**해 주세요.'
    )
  }
  if (isApiError(err) && err.status === 404) {
    return '404: 백엔드에 해당 경로가 없습니다. URL이 맞는지·백엔드 버전이 맞는지 확인해 주세요.'
  }
  if (err instanceof Error) {
    return `세션을 만들 수 없습니다. (${err.message})`
  }
  return '세션을 만들 수 없습니다.'
}

type SortKey = 'updated' | 'title' | 'questions'

export default function HomePage() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState<SessionDto[]>([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const creatingRef = useRef(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [renamePendingId, setRenamePendingId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('updated')

  const refresh = useCallback(async () => {
    setError('')
    const data = await listSessions()
    const arr = Array.isArray(data) ? data : []
    setSessions(filterSessionsForLoginUser(arr, user))
  }, [user])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        await refresh()
      } catch (err) {
        if (!cancelled) {
          setError(sessionListErrorMessage(err))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refresh])

  const displaySessions = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = q ? sessions.filter((s) => s.title.toLowerCase().includes(q)) : [...sessions]
    list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'ko')
      if (sortBy === 'questions') return b.questionCount - a.questionCount || b.updatedAt.localeCompare(a.updatedAt)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
    return list
  }, [sessions, query, sortBy])

  const stats = useMemo(() => {
    const n = sessions.length
    const questions = sessions.reduce((acc, s) => acc + s.questionCount, 0)
    const nodes = sessions.reduce((acc, s) => acc + s.nodeCount, 0)
    const withInsight = sessions.filter((s) => s.hasInsight).length
    return { n, questions, nodes, withInsight }
  }, [sessions])

  const recentSession = useMemo(() => {
    if (!sessions.length) return null
    return [...sessions].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )[0]
  }, [sessions])

  async function tryCreateSession() {
    const t = title.trim()
    if (!t || creatingRef.current) return
    creatingRef.current = true
    setCreating(true)
    setError('')
    try {
      const session = await createSession(t)
      setTitle('')
      await refresh()
      window.location.href = `/sessions/${session.id}`
    } catch (err) {
      setError(createSessionErrorMessage(err))
    } finally {
      creatingRef.current = false
      setCreating(false)
    }
  }

  function handleCreateForm(e: FormEvent) {
    e.preventDefault()
    void tryCreateSession()
  }

  async function handleDelete(id: number, evt: MouseEvent) {
    evt.preventDefault()
    evt.stopPropagation()
    if (!window.confirm('이 세션과 모든 노드를 삭제할까요? 되돌릴 수 없습니다.')) return
    try {
      await deleteSession(id)
      if (editingId === id) {
        setEditingId(null)
        setEditDraft('')
      }
      await refresh()
    } catch {
      setError('삭제에 실패했습니다.')
    }
  }

  function startRename(s: SessionDto, e: MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setEditingId(s.id)
    setEditDraft(s.title)
    setError('')
  }

  function cancelRename() {
    setEditingId(null)
    setEditDraft('')
  }

  async function commitRename(sessionId: number) {
    const next = editDraft.trim()
    if (!next) {
      setError('제목을 입력해 주세요.')
      return
    }
    if (next.length > 255) {
      setError('제목은 255자 이하여야 합니다.')
      return
    }
    setRenamePendingId(sessionId)
    setError('')
    try {
      const updated = await patchSessionTitle(sessionId, next)
      setSessions((prev) => prev.map((x) => (x.id === sessionId ? updated : x)))
      setEditingId(null)
      setEditDraft('')
    } catch (err: unknown) {
      if (isApiError(err) && err.status === 400) {
        setError(readApiMessage(err) ?? '제목이 비어 있거나 255자를 넘었습니다.')
      } else if (isApiError(err) && err.status === 404) {
        setError('해당 세션을 찾을 수 없습니다.')
      } else {
        setError(readApiMessage(err) ?? '제목 수정에 실패했습니다.')
      }
    } finally {
      setRenamePendingId(null)
    }
  }

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-white/90 shadow-sm backdrop-blur-md dark:bg-[#141414]">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.12]"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 50% at 70% 20%, rgb(199 210 254 / 0.45), transparent 55%), radial-gradient(ellipse 60% 40% at 20% 80%, rgb(196 181 253 / 0.25), transparent 50%)',
        }}
      />

      {error ? (
        <div
          role="alert"
          className="relative z-10 w-full shrink-0 border-b border-rose-200/90 bg-rose-50/95 px-4 py-4 text-base leading-relaxed text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/60 dark:text-rose-100"
        >
          {error}
        </div>
      ) : null}

      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-hidden lg:flex-row lg:items-stretch">
        {/* 지난 세션 — 좌측 사이드바 (헤더 블록 없음) */}
        <aside className="flex max-h-[38vh] min-h-0 w-full shrink-0 flex-col overflow-hidden border-b border-slate-200/90 bg-white/40 dark:border-neutral-800 dark:bg-neutral-900/50 lg:max-h-none lg:min-h-0 lg:w-72 lg:shrink-0 lg:self-stretch lg:border-b-0 lg:border-r xl:w-80">
          <div className="shrink-0 border-b border-slate-200/80 bg-white/70 px-3 py-2.5 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-900/75">
            <div className="flex min-w-0 items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="세션 검색…"
                className="min-w-0 flex-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-purple-400 focus:ring-1 focus:ring-purple-100 dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-100 dark:placeholder:text-neutral-500 dark:focus:border-purple-500 dark:focus:ring-purple-950"
              />
              <label className="sr-only" htmlFor="session-sort">
                정렬
              </label>
              <select
                id="session-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-max max-w-[42%] shrink-0 rounded-lg border border-slate-200/90 bg-white py-1.5 pl-2 pr-1.5 text-xs text-slate-800 outline-none [field-sizing:content] focus:border-purple-400 focus:ring-1 focus:ring-purple-100 scheme-light dark:scheme-dark dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-200 dark:focus:border-purple-500 dark:focus:ring-purple-950"
              >
                <option value="updated">최근 수정순</option>
                <option value="title">제목 가나다순</option>
                <option value="questions">질문 수 많은 순</option>
              </select>
            </div>
          </div>
          <div className="scrollbar-chat min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-2">
            {loading ? (
              <p className="px-1 py-2 text-sm text-slate-500 dark:text-slate-400">불러오는 중…</p>
            ) : sessions.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                첫 페이지는 비어 있을 법해요. 오른쪽에서 탐구를 시작해 보세요.
              </p>
            ) : displaySessions.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                검색과 일치하는 세션이 없습니다.
              </p>
            ) : (
              <ul>
                {displaySessions.map((s, i) => (
                  <li
                    key={s.id}
                    className={`group flex gap-2 border-slate-200/80 py-2.5 dark:border-neutral-700/80 ${i > 0 ? 'border-t' : ''}`}
                  >
                    {editingId === s.id ? (
                      <div className="flex min-w-0 flex-1 gap-2" onClick={(e) => e.stopPropagation()}>
                        <div className="min-w-0 flex-1 space-y-2">
                          <input
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            maxLength={255}
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 dark:border-neutral-600 dark:bg-[#1c1c1c] dark:text-slate-100 dark:focus:ring-purple-950"
                            autoFocus
                          />
                        </div>
                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            disabled={renamePendingId === s.id}
                            onClick={() => void commitRename(s.id)}
                            className="rounded-md bg-purple-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            disabled={renamePendingId === s.id}
                            onClick={cancelRename}
                            className="rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 disabled:opacity-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-slate-200"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Link
                          to={`/sessions/${s.id}`}
                          className="min-w-0 flex-1 rounded-md py-0.5 pl-1 transition hover:bg-white/80 dark:hover:bg-neutral-800/80"
                        >
                          <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                            {s.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            노드 {s.nodeCount} · 질문 {s.questionCount}
                            {s.hasInsight ? ' · 인사이트' : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-500">
                            {formatDateTime(s.updatedAt)}
                          </p>
                        </Link>
                        <div className="flex shrink-0 flex-col items-end gap-0.5 self-stretch pt-0.5 opacity-100 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={(e) => startRename(s, e)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-slate-500 hover:border-slate-200/90 hover:bg-white/90 hover:text-purple-700 dark:text-slate-400 dark:hover:border-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-purple-300"
                            aria-label="제목 수정"
                          >
                            <IconPencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => void handleDelete(s.id, e)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-slate-500 hover:border-slate-200/90 hover:bg-white/90 hover:text-rose-700 dark:text-slate-400 dark:hover:border-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-rose-400"
                            aria-label="삭제"
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!loading && sessions.length > 0 ? (
            <div className="shrink-0 border-t border-slate-200/80 px-3 py-3 dark:border-neutral-800">
              <dl className="grid min-w-0 grid-cols-4 gap-1">
                <div className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-slate-200/90 px-1.5 py-1 dark:border-neutral-700">
                  <dt className="min-w-0 truncate text-[9px] font-medium text-slate-500 dark:text-slate-400">세션</dt>
                  <dd className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {stats.n}
                  </dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-slate-200/90 px-1.5 py-1 dark:border-neutral-700">
                  <dt className="min-w-0 truncate text-[9px] font-medium text-slate-500 dark:text-slate-400">질문</dt>
                  <dd className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {stats.questions}
                  </dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-slate-200/90 px-1.5 py-1 dark:border-neutral-700">
                  <dt className="min-w-0 truncate text-[9px] font-medium text-slate-500 dark:text-slate-400">노드</dt>
                  <dd className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {stats.nodes}
                  </dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-slate-200/90 px-1.5 py-1 dark:border-neutral-700">
                  <dt className="min-w-0 truncate text-[9px] font-medium text-slate-500 dark:text-slate-400">인사이트</dt>
                  <dd className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {stats.withInsight}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}
        </aside>

        {/* 새 학습 세션 — 메인 */}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white/30 dark:bg-[#141414]/90">
          <div className="scrollbar-chat flex min-h-0 flex-1 flex-col items-center overflow-y-auto overscroll-y-contain px-4 py-4 sm:py-6">
            <div className="w-full max-w-xl space-y-4 sm:space-y-6 lg:space-y-8">
              {recentSession ? (
                <section className="rounded-2xl border border-purple-200/80 bg-purple-50/50 p-4 dark:border-purple-900/50 dark:bg-purple-950/35 sm:p-5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <p className="min-w-0 text-xs font-semibold leading-snug text-purple-900 dark:text-purple-200">
                      가장 최근에 수정된 세션
                    </p>
                    <Link
                      to={`/sessions/${recentSession.id}`}
                      className="inline-flex shrink-0 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-purple-700 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      이어서 열기
                    </Link>
                  </div>
                  <p className="mt-2 truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {recentSession.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {formatDateTime(recentSession.updatedAt)}
                  </p>
                </section>
              ) : null}

              <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-md backdrop-blur-sm dark:border-neutral-800 dark:bg-[#1c1c1c]/95 sm:p-8">
                <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  새 학습 세션
                </h1>
                <div className="mt-5 max-w-xl space-y-4 text-left text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:mx-auto">
                  <div className="space-y-2.5">
                    <p>
                      AI로 답만 빠르게 얻을수록, 질문을 다듬고 막힌 지점을 짚으며 생각을 재구성하는 과정은 흐려지기
                      쉽습니다.
                    </p>
                    <p>
                      요약·질의응답처럼 결과만 쌓이면{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        처음 무엇이 궁금했는지
                      </span>
                      ,{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        이해가 어떻게 넓어졌는지
                      </span>
                      를 남기고 되돌아보기 어렵습니다. 사고력·자기주도 복습으로 이어지기도 힘듭니다.
                    </p>
                  </div>
                  <div className="border-t border-slate-200/90 pt-4 dark:border-neutral-700">
                    <p className="text-slate-900 dark:text-white">
                      <span className="font-semibold text-purple-700 dark:text-purple-300">이 서비스는</span> 탐구
                      대화를{' '}
                      <span className="font-medium text-purple-700 dark:text-purple-300">노드와 마인드맵</span>으로
                      쌓고,{' '}
                      <span className="font-medium text-purple-700 dark:text-purple-300">학습 회고</span>로 한 세션의
                      흐름을 정리해{' '}
                      <span className="font-medium text-purple-700 dark:text-purple-300">사고의 궤적</span>이 보이도록
                      돕습니다.
                    </p>
                  </div>
                </div>
                <form onSubmit={handleCreateForm} className="mt-8">
                  <div className="flex items-end gap-0.5 rounded-xl border border-slate-300 bg-white pr-0.5 pb-0.5 dark:border-neutral-700 dark:bg-[#1c1c1c]">
                    <textarea
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      rows={1}
                      maxLength={255}
                      placeholder="주제나 첫 질문을 입력하세요."
                      style={{ minHeight: HOME_SESSION_INPUT_MIN_H }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          void tryCreateSession()
                        }
                      }}
                      disabled={creating}
                      className="scrollbar-chat max-h-[220px] min-h-0 flex-1 resize-none overflow-y-auto bg-transparent py-1.5 pl-3 pr-1 text-base leading-snug text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-neutral-500"
                    />
                    <button
                      type="submit"
                      aria-label={creating ? '만드는 중' : '세션 열기'}
                      disabled={creating || !title.trim()}
                      className="mb-0 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-purple-600 transition hover:bg-purple-50 disabled:pointer-events-none disabled:opacity-40 dark:text-purple-400 dark:hover:bg-neutral-800"
                    >
                      <IconSend className="h-4 w-4" />
                    </button>
                  </div>
                  {creating ? (
                    <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">세션을 여는 중…</p>
                  ) : null}
                </form>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
