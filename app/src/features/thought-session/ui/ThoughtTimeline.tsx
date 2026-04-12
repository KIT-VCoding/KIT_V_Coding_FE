import type { StoredSession } from '../model/sessionStore'

interface ThoughtTimelineProps {
  session: StoredSession
}

export default function ThoughtTimeline({ session }: ThoughtTimelineProps) {
  const timeline = [
    { title: '처음 내 생각', content: session.initialThought },
    { title: '질문 이유', content: session.questionReason },
    { title: 'AI 답변 요약', content: session.aiAnswer },
    { title: '채택한 부분', content: session.adoptedPoints },
    {
      title: '반박/수정한 부분',
      content: session.refutedPoints?.trim() || '반박/수정한 내용 없음',
    },
    { title: '최종 내 생각', content: session.finalThought },
  ]

  return (
    <ol className="space-y-4">
      {timeline.map((item, idx) => (
        <li
          key={item.title}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Step {idx + 1}
          </p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">{item.title}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.content}</p>
        </li>
      ))}
    </ol>
  )
}
