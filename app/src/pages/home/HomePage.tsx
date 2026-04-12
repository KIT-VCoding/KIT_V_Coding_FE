import { useCallback, useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react'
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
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
      setCreating(false)
    }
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
    <div className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-white/90 shadow-sm backdrop-blur-md dark:bg-[#141414] lg:min-h-[calc(100dvh-5.5rem)]">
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

      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col lg:flex-row">
        {/* 지난 세션 — 좌측 사이드바 (헤더 블록 없음) */}
        <aside className="flex max-h-[46vh] w-full shrink-0 flex-col border-b border-slate-200/90 bg-white/40 dark:border-neutral-800 dark:bg-neutral-900/50 lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r xl:w-88">
          <div className="shrink-0 space-y-2 border-b border-slate-200/80 bg-white/70 px-3 py-2.5 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-900/75">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="세션 검색…"
              className="w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950"
            />
            <label className="sr-only" htmlFor="session-sort">
              정렬
            </label>
            <select
              id="session-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full rounded-lg border border-slate-200/90 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 scheme-light dark:scheme-dark dark:border-neutral-700 dark:bg-[#1c1c1c] dark:text-slate-200 dark:focus:border-indigo-500 dark:focus:ring-indigo-950"
            >
              <option value="updated">최근 수정순</option>
              <option value="title">제목 가나다순</option>
              <option value="questions">질문 수 많은 순</option>
            </select>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
            {loading ? (
              <p className="px-1 py-2 text-sm text-slate-500 dark:text-slate-400">불러오는 중…</p>
            ) : sessions.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                세션이 없습니다. 오른쪽에서 새 세션을 만들 수 있습니다.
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
                    className={`flex gap-2 border-slate-200/80 py-2.5 dark:border-neutral-700/80 ${i > 0 ? 'border-t' : ''}`}
                  >
                    {editingId === s.id ? (
                      <div className="flex min-w-0 flex-1 gap-2" onClick={(e) => e.stopPropagation()}>
                        <div className="min-w-0 flex-1 space-y-2">
                          <input
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            maxLength={255}
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-neutral-600 dark:bg-[#1c1c1c] dark:text-slate-100 dark:focus:ring-indigo-950"
                            autoFocus
                          />
                        </div>
                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            disabled={renamePendingId === s.id}
                            onClick={() => void commitRename(s.id)}
                            className="rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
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
                        <div className="flex shrink-0 flex-col justify-start gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={(e) => startRename(s, e)}
                            className="rounded border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-700 shadow-sm hover:border-indigo-300 hover:text-indigo-800 dark:border-neutral-600 dark:bg-neutral-800 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:text-indigo-300"
                          >
                            제목 수정
                          </button>
                          <button
                            type="button"
                            onClick={(e) => void handleDelete(s.id, e)}
                            className="rounded border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-600 shadow-sm hover:border-rose-300 hover:text-rose-800 dark:border-neutral-600 dark:bg-neutral-800 dark:text-slate-300 dark:hover:border-rose-500 dark:hover:text-rose-300"
                          >
                            삭제
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* 새 학습 세션 — 메인 */}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-white/30 dark:bg-[#141414]/90">
          <div className="flex flex-1 flex-col items-center overflow-y-auto px-4 py-8">
            <div className="w-full max-w-xl space-y-8">
              {!loading && sessions.length > 0 ? (
                <section className="rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-sm backdrop-blur-sm dark:border-neutral-800 dark:bg-[#1c1c1c]/95 sm:p-6">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    학습 요약
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">목록 API 기준으로 집계한 값입니다.</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl bg-slate-50/90 px-3 py-3 dark:bg-neutral-800/80">
                      <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">세션</dt>
                      <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {stats.n}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 px-3 py-3 dark:bg-neutral-800/80">
                      <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">누적 질문</dt>
                      <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {stats.questions}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 px-3 py-3 dark:bg-neutral-800/80">
                      <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">노드</dt>
                      <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {stats.nodes}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 px-3 py-3 dark:bg-neutral-800/80">
                      <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">인사이트 세션</dt>
                      <dd className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {stats.withInsight}
                      </dd>
                    </div>
                  </dl>
                </section>
              ) : null}

              {recentSession ? (
                <section className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/35 sm:p-5">
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    가장 최근에 수정된 세션
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {recentSession.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {formatDateTime(recentSession.updatedAt)}
                  </p>
                  <Link
                    to={`/sessions/${recentSession.id}`}
                    className="mt-3 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    이어서 열기
                  </Link>
                </section>
              ) : null}

              <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-md backdrop-blur-sm dark:border-neutral-800 dark:bg-[#1c1c1c]/95 sm:p-8">
                <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  새 학습 세션
                </h1>
                <p className="mt-3 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  주제나 첫 질문을 적으면 새 세션이 열립니다. 채팅으로 탐구하고 마인드맵·학습 회고로 정리할 수
                  있습니다.
                </p>
                <ul className="mt-6 space-y-2 text-left text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  <li className="flex gap-2">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">1.</span>
                    제목은 나중에 세션 안에서도 바꿀 수 있어요.
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">2.</span>
                    왼쪽 목록에서 제목 수정·삭제는 즉시 API에 반영됩니다.
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">3.</span>
                    검색·정렬은 브라우저에서만 동작하고 서버를 다시 부르지 않아요.
                  </li>
                </ul>
                <form onSubmit={handleCreate} className="mt-8 flex flex-col gap-3">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={255}
                    placeholder="예: 광합성이 궁금해요"
                    className="min-h-[48px] w-full rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-slate-100 dark:placeholder:text-neutral-500 dark:focus:ring-indigo-950/60"
                  />
                  <button
                    type="submit"
                    disabled={creating || !title.trim()}
                    className="min-h-[48px] w-full rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {creating ? '만드는 중…' : '세션 만들기'}
                  </button>
                </form>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
