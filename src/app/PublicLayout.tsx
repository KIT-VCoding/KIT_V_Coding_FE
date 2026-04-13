import { Outlet } from 'react-router-dom'

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh min-h-screen flex-col bg-white text-slate-900 dark:bg-[#141414] dark:text-slate-100">
      <header className="shrink-0 border-b border-slate-200/90 bg-white/90 shadow-sm backdrop-blur-md dark:border-neutral-800 dark:bg-[#141414] dark:shadow-none dark:backdrop-blur-none">
        <div className="w-full px-4 py-3 sm:py-4">
          <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
            사고과정 시각화 학습 AI
          </span>
        </div>
      </header>
      <main className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto bg-white px-4 py-6 dark:bg-[#141414] sm:py-8">
        <div className="my-auto flex w-full justify-center">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
