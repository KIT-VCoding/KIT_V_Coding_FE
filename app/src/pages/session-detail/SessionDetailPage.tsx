import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../features/auth/model/useAuth'
import { getSessionById } from '../../features/thought-session/model/sessionStore'
import ThoughtTimeline from '../../features/thought-session/ui/ThoughtTimeline'
import { formatDateTime, getShiftScore } from '../../shared/lib/format'

export default function SessionDetailPage() {
  const { user } = useAuth()
  const userKey = user != null ? String(user.id) : null
  const { sessionId } = useParams<{ sessionId: string }>()
  const session = getSessionById(sessionId, userKey)

  if (!session) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm text-slate-700">해당 기록을 찾을 수 없습니다.</p>
        <Link
          to="/"
          className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
        >
          대시보드로 돌아가기
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <Link to="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← 대시보드
        </Link>
        <h2 className="mt-2 text-xl font-bold text-slate-900">{session.title}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>생성: {formatDateTime(session.createdAt)}</span>
          <span className="text-slate-400">|</span>
          <span>사고 변화 점수: {getShiftScore(session.initialThought, session.finalThought)}</span>
        </div>
      </div>
      <ThoughtTimeline session={session} />
    </section>
  )
}
