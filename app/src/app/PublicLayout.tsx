import { Outlet } from 'react-router-dom'

export default function PublicLayout() {
  return (
    <div className="min-h-screen text-slate-900">
      <header className="border-b border-slate-200/90 bg-white/90 shadow-sm backdrop-blur-md">
        <div className="w-full px-5 py-4 sm:px-8 lg:px-10">
          <span className="text-lg font-bold tracking-tight text-slate-900">
            사고과정 시각화 학습 AI
          </span>
        </div>
      </header>
      <main className="w-full px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <Outlet />
      </main>
    </div>
  )
}
