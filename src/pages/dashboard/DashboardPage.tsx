import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import { getSessions, type StoredSession } from '../../features/thought-session/model/sessionStore'
import { formatDateTime, getShiftScore } from '../../shared/lib/format'

type MessageRole = 'user' | 'assistant'

interface ChatMessage {
  id: string
  role: MessageRole
  content: string
}

export default function DashboardPage() {
  const { user } = useAuth()
  const userKey = user != null ? String(user.id) : null
  const sessions = useMemo(() => getSessions(userKey), [userKey])
  const [showVisualization, setShowVisualization] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '안녕하세요. 생각의 근거를 정리해 보세요. 질문을 입력하면 핵심 포인트를 정리해서 다음 사고 단계로 이어갈 수 있게 도와드릴게요.',
    },
  ])

  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return { count: 0, avgShiftScore: 0, latest: null as StoredSession | null }
    }
    const totalShift = sessions.reduce((sum, session) => {
      return sum + getShiftScore(session.initialThought, session.finalThought)
    }, 0)
    return {
      count: sessions.length,
      avgShiftScore: Math.round(totalShift / sessions.length),
      latest: sessions[0] ?? null,
    }
  }, [sessions])

  function handleSend() {
    const content = chatInput.trim()
    if (!content) return

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content,
    }
    const assistantMessage: ChatMessage = {
      id: `${Date.now()}-assistant`,
      role: 'assistant',
      content:
        '좋아요. 지금 문장을 근거/반례/최종 판단으로 나눠 기록해 보세요. 그러면 사고 변화가 더 선명하게 보입니다.',
    }

    setMessages((prev) => [...prev, userMessage, assistantMessage])
    setChatInput('')
  }

  return (
    <>
      <section className="mx-auto flex min-h-[calc(100vh-180px)] w-full max-w-3xl items-center">
        <div className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
                Thought Trace Chat
              </p>
              <h2 className="text-base font-semibold text-slate-900">사고 기록 대화창</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowVisualization(true)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-purple-400 hover:text-purple-700"
            >
              시각화 자료 보기
            </button>
          </div>

          <div className="h-[420px] space-y-4 overflow-y-auto bg-slate-50 px-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'bg-purple-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder="질문이나 생각을 입력하세요."
                rows={2}
                className="min-h-[56px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
              <button
                type="button"
                onClick={handleSend}
                className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-700"
              >
                전송
              </button>
            </div>
          </div>
        </div>
      </section>

      {showVisualization ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">학습 기록 시각화</h3>
                <p className="text-sm text-slate-600">저장된 사고 기록을 빠르게 확인할 수 있어요.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVisualization(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
              >
                닫기
              </button>
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <StatCard label="총 기록 수" value={`${stats.count}`} />
              <StatCard label="평균 사고 변화" value={`${stats.avgShiftScore}점`} />
              <StatCard
                label="최근 기록 시각"
                value={stats.latest ? formatDateTime(stats.latest.createdAt) : '-'}
              />
            </div>

            <div className="max-h-[320px] space-y-2 overflow-y-auto">
              {sessions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                  저장된 기록이 없습니다.
                </p>
              ) : (
                sessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{session.title}</p>
                      <p className="text-xs text-slate-500">{formatDateTime(session.createdAt)}</p>
                    </div>
                    <Link
                      to={`/sessions/${session.id}`}
                      className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                    >
                      상세 보기
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  )
}
