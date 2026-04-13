export default function EmptyState() {
  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white/90 px-6 py-12 text-center shadow-sm">
      <p className="text-base font-semibold text-slate-800">아직 저장된 사고 기록이 없어요.</p>
      <p className="mt-2 text-base leading-relaxed text-slate-600">
        왼쪽 폼을 작성해서 첫 학습 기록을 만들어 보세요.
      </p>
    </section>
  )
}
