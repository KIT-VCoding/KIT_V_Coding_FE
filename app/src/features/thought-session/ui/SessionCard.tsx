import { Link } from 'react-router-dom'
import type { StoredSession } from '../model/sessionStore'
import { formatDateTime, getShiftScore } from '../../../shared/lib/format'

interface SessionCardProps {
  session: StoredSession
  onDelete: (id: string) => void
}

export default function SessionCard({ session, onDelete }: SessionCardProps) {
  const shiftScore = getShiftScore(session.initialThought, session.finalThought)

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{session.title}</h3>
          <p className="mt-1 text-xs text-slate-500">생성: {formatDateTime(session.createdAt)}</p>
        </div>
        <span className="rounded-full bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700">
          변화 점수 {shiftScore}
        </span>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-700">{session.finalThought}</p>
      <div className="mt-4 flex items-center gap-2">
        <Link
          to={`/sessions/${session.id}`}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
        >
          상세 보기
        </Link>
        <button
          type="button"
          onClick={() => onDelete(session.id)}
          className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
        >
          삭제
        </button>
      </div>
    </article>
  )
}
