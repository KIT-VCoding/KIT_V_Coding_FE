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
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 sm:gap-4 sm:px-8 lg:px-10">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 transition hover:text-indigo-700 dark:text-white dark:hover:text-indigo-300"
          >
            사고과정 시각화 학습 AI
          </Link>
          <p className="hidden max-w-3xl flex-1 text-center text-sm leading-relaxed text-slate-600 md:block lg:text-[15px] dark:text-slate-400">
            질문·탐구·이해 수정을 노드로 남기고, 마인드맵과 학습 회고로 흐름을 돌아봅니다.
          </p>
          <HeaderProfileMenu />
        </div>
      </header>
      <main
        className={
          isHome
            ? 'flex min-h-0 w-full flex-1 flex-col p-0'
            : isSessionWorkspace
              ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white dark:bg-[#141414]'
              : 'flex min-h-0 w-full flex-1 flex-col bg-white px-5 py-8 sm:px-8 lg:px-10 lg:py-10 dark:bg-[#141414]'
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
