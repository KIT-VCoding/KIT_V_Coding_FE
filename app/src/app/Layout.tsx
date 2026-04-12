import { Link, Outlet, useLocation } from 'react-router-dom'
import HeaderProfileMenu from './HeaderProfileMenu'

export default function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isSessionWorkspace = /^\/sessions\/[^/]+$/.test(pathname)

  return (
    <div
      className={
        isSessionWorkspace
          ? 'flex h-dvh max-h-dvh min-h-0 flex-col overflow-hidden text-slate-900 dark:text-slate-100'
          : 'flex min-h-screen flex-col text-slate-900 dark:text-slate-100'
      }
    >
      <header className="border-b border-slate-200/90 bg-white shadow-sm dark:border-neutral-800 dark:bg-[#141414]">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-4">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 transition hover:text-indigo-700 dark:text-white dark:hover:text-indigo-300"
          >
            사고과정 시각화 학습 AI
          </Link>
          <div className="hidden min-w-0 flex-1 justify-center overflow-x-auto md:flex">
            <p className="whitespace-nowrap text-center text-sm leading-relaxed text-slate-600 lg:text-[15px] dark:text-slate-400">
              질문·탐구·이해 수정을 노드로 남기고, 마인드맵과 학습 회고로 흐름을 돌아봅니다.
            </p>
          </div>
          <HeaderProfileMenu />
        </div>
      </header>
      <main
        className={
          isHome
            ? 'flex min-h-0 w-full flex-1 flex-col bg-white p-0 dark:bg-[#141414]'
            : isSessionWorkspace
              ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white dark:bg-[#141414]'
              : 'flex min-h-0 w-full flex-1 flex-col bg-white px-4 py-8 dark:bg-[#141414]'
        }
      >
        <div
          className={
            isSessionWorkspace
              ? 'flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden'
              : 'flex min-h-0 w-full flex-1 flex-col'
          }
        >
          <Outlet />
        </div>
      </main>
    </div>
  )
}
